import sqlite3
import time

from abc import ABC, abstractmethod

class Repo(ABC):
    def __init__(self, folder, name):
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
        print(f"{name} file built successfully")
        connection.close()

        self.file_path = file_path

    #todo:: fix non empty file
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
    def add_to_file(self, data):
        pass

    def pop_from_file(self):
        connection = sqlite3.connect(self.file_path)
        cursor = connection.cursor()

        cursor.execute("SELECT * FROM data ORDER BY ROWID ASC LIMIT 1")
        line = cursor.fetchone()

        cursor.execute("DELETE FROM data WHERE rowid= (SELECT rowid FROM data order by rowid limit 1)")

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
    def __init__(self, folder, name):
        super().__init__(folder, name)
        connection = sqlite3.connect(self.file_path)
        cursor = connection.cursor()
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS data (
                id INTEGER PRIMARY KEY,
                id_temp INTEGER,
                name TEXT,
                time TIMESTAMP
            )
        """)
        connection.commit()
        connection.close()

    def add_to_file(self, data):
        ##todo:: add edge cases
        id_temp, name, time_stamp = data[0], data[1], data[2]
        connection = sqlite3.connect(self.file_path)
        cursor = connection.cursor()

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS data (
                id INTEGER PRIMARY KEY,
                id_temp INTEGER,
                name TEXT,
                time TIMESTAMP
            )
        """)

        cursor.execute(
            "INSERT INTO data (id_temp, name, time) VALUES (?, ?, ?)",
            (id_temp, name, time_stamp)
        )
        connection.commit()
        connection.close()

        return True

class HistoryRepo(Repo):
    def __init__(self, folder, name, history_max):
        super().__init__(folder, name)

        connection = sqlite3.connect(self.file_path)
        cursor = connection.cursor()
        cursor.execute("""
                    CREATE TABLE IF NOT EXISTS historyData (
                        id INTEGER PRIMARY KEY,
                        id_temp INTEGER,
                        name TEXT,
                        start_time TIMESTAMP,
                        end_time TIMESTAMP
                    )
                """)

        connection.commit()
        connection.close()

        self.history_size = 0
        self.history_max = history_max

    def add_to_file(self, data):
        ##todo:: add edge cases
        self.history_size += 1

        id_temp, name, start_time_stamp, end_time_stamp = data[0], data[1], data[2], data[3]

        connection = sqlite3.connect(self.file_path)
        cursor = connection.cursor()

        if self.history_size >= self.history_max:
            self.pop_from_file()
            self.history_size -= 1

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS historyData (
                id INTEGER PRIMARY KEY,
                id_temp INTEGER,
                name TEXT,
                start_time TIMESTAMP,
                end_time TIMESTAMP
            )
        """)

        cursor.execute(
            "INSERT INTO historyData (id_temp, name, start_time, end_time) VALUES (?, ?, ?, ?)",
            (id_temp, name, start_time_stamp, end_time_stamp)
        )
        connection.commit()
        connection.close()

        return True


#q = QueueRepo("C:\\Users\\hoita\\PycharmProjects\\queue_manger\\repos", "online")

# q.add_to_file([1, "itai", time.time()])
# print(q.pop_from_file())
# print(q.is_empty())
# q.add_to_file([2, "mama", time.time()])
# q.add_to_file([3, "yaki", time.time()])
#
# print(q.pop_from_file())
# q.see_file()
# print(q.is_empty())

#
# q.add_to_file(1, "itai", time.time())
# time.sleep(0.5)
# q.add_to_file(2, "hana", time.time())
# time.sleep(0.5)
# q.add_to_file(3,"mama", time.time())
# time.sleep(0.5)
# q.add_to_file(4, "abba", time.time())
#
# print(q.pop_from_file())
# print(q.pop_from_file())
# print(q.pop_from_file())
# print(q.pop_from_file())
# print(q.is_empty())
# q.see_file()
#
# q.add_to_file(5, "abba", time.time())
# q.see_file()
# print(q.is_empty())
# q.see_file()
