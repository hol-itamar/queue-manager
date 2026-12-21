import sqlite3
from abc import ABC, abstractmethod
from repo import QueueRepo, HistoryRepo
from SingleQueue import SingleQueue
from settings import database_table, database_insert

def test_is_empty():
    r = QueueRepo(data_table=database_table, data_insert=database_insert)
    empty = r.is_empty()
    if not empty:
        print("test_is_empty: test 1 failed")

    r.add_to_file(SingleQueue(1, "temp", -1))
    not_empty = r.is_empty()
    if not not_empty:
        print("test_is_empty: test 2 failed")

    h = HistoryRepo(data_table=database_table, data_insert=database_insert)
    empty = h.is_empty()
    if not empty:
        print("test_is_empty: test 3 failed")

    h.add_to_file(SingleQueue(1, "temp", -1))
    not_empty = h.is_empty()
    if not not_empty:
        print("test_is_empty: test 4 failed")
    return


def test_pop_from_file(self):
    r = QueueRepo(data_table=database_table, data_insert=database_insert)
    empty = r.pop_from_file()
    if not empty:
        print("pop_from_file: test 1 failed")

    r.add_to_file(SingleQueue(1, "temp", -1))
    not_empty = r.pop_from_file()
    if not_empty == SingleQueue(1, "temp", -1):
        print("pop_from_file: test 1 failed")

