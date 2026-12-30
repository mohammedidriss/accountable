import pytest


@pytest.fixture
def board(client, add):
    """Three deals in New (A, B, C) and two in Won (W1, W2)."""
    ids = {}
    for name, stage in [("A", "new"), ("B", "new"), ("C", "new"), ("W2", "won"), ("W1", "won")]:
        ids[name] = add("deals", name=name, value=100, stage=stage)["id"]

    class Board:
        def move(self, name, stage, index):
            return client.post(
                f"/api/deals/{ids[name]}/move", json={"stage": stage, "index": index}
            ).json()

        def edit(self, name, **values):
            return client.patch(f"/api/deals/{ids[name]}", json=values).json()

        def delete(self, name):
            client.delete(f"/api/deals/{ids[name]}")

        def column(self, stage):
            cards = [deal for deal in client.get("/api/deals").json() if deal["stage"] == stage]
            cards.sort(key=lambda deal: deal["position"])
            assert [card["position"] for card in cards] == list(range(len(cards)))
            return "".join(card["name"] for card in cards)

        def timeline(self, name):
            page = client.get(f"/api/deals/{ids[name]}").json()
            return [entry["description"] for entry in page["timeline"]]

    return Board()


def test_new_deals_go_to_the_bottom_but_to_the_top_of_won(board):
    assert board.column("new") == "ABC"
    assert board.column("won") == "W1W2"


@pytest.mark.parametrize(
    ("card", "index", "order"),
    [("C", 0, "CAB"), ("A", 1, "BAC"), ("A", 2, "BCA"), ("B", 1, "ABC"), ("A", 99, "BCA")],
)
def test_moving_within_a_column(board, card, index, order):
    board.move(card, "new", index)

    assert board.column("new") == order
    assert board.timeline(card) == []


@pytest.mark.parametrize(("index", "order"), [(0, "BW1W2"), (1, "W1BW2"), (2, "W1W2B")])
def test_moving_to_another_column(board, index, order):
    moved = board.move("B", "won", index)

    assert (moved["stage"], moved["probability"], moved["close_date"]) == ("won", 100, "2026-12-29")
    assert board.column("won") == order
    assert board.column("new") == "AC"
    assert board.timeline("B") == ["Moved from New to Won"]


def test_a_stage_changed_in_the_form(board):
    board.edit("A", stage="won")
    assert board.column("won") == "AW1W2"
    assert board.column("new") == "BC"

    board.edit("W2", stage="new")
    assert board.column("new") == "BCW2"


def test_deleting_leaves_no_gap(board):
    board.delete("B")
    assert board.column("new") == "AC"
