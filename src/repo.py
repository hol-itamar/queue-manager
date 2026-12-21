import sqlite3
from abc import ABC, abstractmethod
import os


class Repo(ABC):

    def __init__(self, folder="", name="database", data_table="", data_insert=""):
        if name is None or name == "":
            raise Exception(f"the name of the file it's: {folder}")
        if data_table is None or data_table == "":
            raise Exception(f"can't add tickets to queue because the meta-data can't be: {data_table}")
        if data_insert is None or data_insert == "":
            raise Exception(f"can't add tickets to queue because the meta-data is {data_insert}")
        if folder is not None and not os.path.isdir(folder):
            raise Exception(f"the path \"{folder}\" root is not a folder")
        if folder is None or folder == "":
            raise Exception(f"the path root is not a folder it's: {folder}")
        if folder is None:
            raise Exception(f"the path root is {folder}")

        file_path = folder + "/" + name +".db"

        connection = sqlite3.connect(file_path)
        cursor = connection.cursor()
        cursor.execute(data_table)
        connection.commit()
        connection.close()
        print(f"{name} file built successfully")

        self.file_path = file_path
        self.data_table = data_table
        self.data_insert = data_insert


    def is_empty(self):
        connection = sqlite3.connect(self.file_path)
        cursor = connection.cursor()

        cursor.execute("SELECT * FROM data ORDER BY ROWID ASC LIMIT 1")
        exist = cursor.fetchone()
        connection.close()

        return True if (exist is None) else False


    @abstractmethod
    def add_to_file(self, ticket):
        pass


    def pop_ticket(self):
        if self.is_empty():
            return None

        connection = sqlite3.connect(self.file_path)
        cursor = connection.cursor()

        cursor.execute("SELECT * FROM data ORDER BY ROWID ASC LIMIT 1")
        queue = cursor.fetchone()

        cursor.execute("DELETE FROM data WHERE rowid= (SELECT rowid FROM data order by rowid limit 1)")

        connection.commit()
        connection.close()

        return queue


    def get_n_latest(self, n):
        """
        :return
        :param n: the latest n tickets (if the is less it will return all the tickets
        :return: tuple of (id, name, adding_time, serve_time)
        """
        if n < 0:
            return None
        connection = sqlite3.connect(self.file_path)
        cursor = connection.cursor()

        cursor.execute(f"SELECT * FROM data ORDER BY ROWID DESC LIMIT {n}")
        rows = cursor.fetchall()

        connection.commit()
        connection.close()
        return rows


    def count_rows(self):
        connection = sqlite3.connect(self.file_path)
        cursor = connection.cursor()

        cursor.execute(f"SELECT Count(*) FROM data")
        rows_count = cursor.fetchone()
        connection.commit()
        connection.close()
        return rows_count[0]


    def get_file(self):
        if self.is_empty():
            return []

        connection = sqlite3.connect(self.file_path)
        cursor = connection.cursor()

        cursor.execute("SELECT * FROM data")
        rows = cursor.fetchall()

        connection.close()
        return rows


class QueueRepo(Repo):

    def add_to_file(self, ticket):
        if not ticket:
            return True

        connection = sqlite3.connect(self.file_path)
        cursor = connection.cursor()

        cursor.execute(self.data_table)

        cursor.execute(self.data_insert, ticket.make_tuple())
        connection.commit()
        connection.close()

        return True


class HistoryRepo(Repo):

    def __init__(self, folder, name, data_table, data_insert, history_max):
        super().__init__(folder, name, data_table, data_insert)

        self.history_size = 0
        self.history_max = history_max


    def add_to_file(self, ticket):
        if not ticket:
            return True

        self.history_size += 1

        if self.history_size >= self.history_max:
            self.pop_ticket()
            self.history_size -= 1


        connection = sqlite3.connect(self.file_path)
        cursor = connection.cursor()

        cursor.execute(self.data_table)
        cursor.execute(self.data_insert, ticket.make_tuple())

        connection.commit()
        connection.close()

        return True
