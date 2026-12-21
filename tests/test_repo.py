from src.repo import QueueRepo, HistoryRepo
from src.Ticket import Ticket
from src.settings import database_table, database_insert

def test_is_empty():
    r = QueueRepo("../data", "test", data_table=database_table, data_insert=database_insert)
    empty = r.is_empty()
    if not empty:
        print("test_is_empty: test 1 failed")

    r.add_to_file(Ticket(1, "temp", -1))
    not_empty = r.is_empty()
    if not not_empty:
        print("test_is_empty: test 2 failed")

    h = HistoryRepo(data_table=database_table, data_insert=database_insert)
    empty = h.is_empty()
    if not empty:
        print("test_is_empty: test 3 failed")

    h.add_to_file(Ticket(1, "temp", -1))
    not_empty = h.is_empty()
    if not not_empty:
        print("test_is_empty: test 4 failed")
    return


def test_pop_ticket():
    r = QueueRepo(data_table=database_table, data_insert=database_insert)
    empty = r.pop_ticket()
    if not empty:
        print("pop_from_file: test 1 failed")

    r.add_to_file(Ticket(1, "temp", -1))
    not_empty = r.pop_ticket()
    if not_empty == Ticket(1, "temp", -1):
        print("pop_from_file: test 1 failed")
