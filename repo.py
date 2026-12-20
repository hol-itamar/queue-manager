import sqlite3
from abc import ABC, abstractmethod



class Repo(ABC):
    def __init__(self, folder, name, data_table, data_insert):
        """
        if the is no priory list enter [] or None value
        """

        # todo:: add the right edge case: folder == ""
        if folder is None:
            raise "the folder root for the file is not valid"
        if name is None or name == "":
            raise "the name for the file is not valid"

        file_path = folder + "\\" + name +".db"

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
        if exist is None:
            return True
        else:
            return False


    @abstractmethod
    def add_to_file(self, queue):
        pass

    def pop_from_file(self):
        if self.is_empty():
            return None

        connection = sqlite3.connect(self.file_path)
        cursor = connection.cursor()

        cursor.execute("SELECT * FROM data ORDER BY ROWID ASC LIMIT 1")
        line = cursor.fetchone()

        cursor.execute("DELETE FROM data WHERE rowid= (SELECT rowid FROM data order by rowid limit 1)")

        connection.commit()
        connection.close()

        return line

    def get_n_latest(self, n):
        """
        :return
        :param n: the latest n queues
        :return: tuple of (id, name, adding_time, serve_time)
        """
        connection = sqlite3.connect(self.file_path)
        cursor = connection.cursor()

        cursor.execute(f"SELECT * FROM data ORDER BY ROWID DESC LIMIT {n}")
        rows = cursor.fetchall()

        line = []
        for row in rows:
            line.append(row)

        connection.commit()
        connection.close()
        return line

    def see_file(self):
        if self.is_empty():
            return

        connection = sqlite3.connect(self.file_path)
        cursor = connection.cursor()

        cursor.execute("SELECT * FROM data")
        rows = cursor.fetchall()

        for row in rows:
            print(row)

        connection.close()

class QueueRepo(Repo):

    def add_to_file(self, queue):
        ##todo:: add edge cases

        connection = sqlite3.connect(self.file_path)
        cursor = connection.cursor()

        cursor.execute(self.data_table)

        cursor.execute(self.data_insert,queue.make_tuple())
        connection.commit()
        connection.close()

        return True

class HistoryRepo(Repo):
    def __init__(self, folder, name, data_table, data_insert, history_max):
        super().__init__(folder, name, data_table, data_insert)

        self.history_size = 0
        self.history_max = history_max

    def add_to_file(self, queue):
        ##todo:: add edge cases
        self.history_size += 1

        if self.history_size >= self.history_max:
            self.pop_from_file()
            self.history_size -= 1


        connection = sqlite3.connect(self.file_path)
        cursor = connection.cursor()

        cursor.execute(self.data_table)
        cursor.execute(self.data_insert, queue.make_tuple())

        connection.commit()
        connection.close()

        return True

# from queue_tables import history_table, history_insert
# import time #todo::remove
# from SingleQueue import SingleQueue
# q = QueueRepo("C:\\Users\\hoita\\PycharmProjects\\queue_manger\\repos", "online", history_table, history_insert)
# qe = SingleQueue(1, "itai1", time.time())
# q.add_to_file(qe)
#
# print(q.pop_from_file())
# print(q.pop_from_file())
#
# q.add_to_file(SingleQueue(2, "itai2", time.time()))
# q.add_to_file(SingleQueue(3, "itai3", time.time()))
#
# print(q.pop_from_file())
# q.see_file()
# print("end")
#
# q = HistoryRepo("C:\\Users\\hoita\\PycharmProjects\\queue_manger\\repos", "real", history_table, history_insert, 1000)
# qe = SingleQueue(1, "itai1", time.time())
# q.add_to_file(qe)
#
# print(q.pop_from_file())
# print(q.pop_from_file())
#
# q.add_to_file(SingleQueue(2, "itai2", time.time()))
# q.add_to_file(SingleQueue(3, "itai3", time.time()))
#
# print(q.pop_from_file())
# q.see_file()

expected = """
online file built successfully
(1, 1, 'itai1', 1797787777.2727106, 0)
None
(1, 2, 'itai2', 1797787777.2932377, 0)
(2, 3, 'itai3', 1797787777.300077, 0)
end
real file built successfully
(1, 1, 'itai1', 1797787777.3278797, 0)
None
(1, 2, 'itai2', 1797787777.3475344, 0)
(2, 3, 'itai3', 1797787777.35267, 0)

"""

# from queue_tables import history_table, history_insert
# import time #todo::remove
# from SingleQueue import SingleQueue
# q = QueueRepo("C:\\Users\\hoita\\PycharmProjects\\queue_manger\\repos", "online", history_table, history_insert)
# # qe = SingleQueue(1, "itai1", time.time())
# q.add_to_file(SingleQueue(1, "itai1", time.time()))
# q.add_to_file(SingleQueue(2, "itai2", time.time()))
# q.add_to_file(SingleQueue(3, "itai3", time.time()))
# q.add_to_file(SingleQueue(4, "itai4", time.time()))
#
# print(q.get_n_latest(4))
