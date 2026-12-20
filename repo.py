import sqlite3
import time

class Repo:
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
        print(f"{name} file built suspenseful")
        connection.close()

        self.file_path = file_path

    def add_to_file(self, id_temp, name, time_stamp):
        ##todo:: add edge cases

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
        #cursor.execute("SELECT * FROM data ORDER BY ROWID DESC LIMIT 1")
        #line = cursor.fetchone()
        #print("added successfully", line[0])

        connection.commit()
        connection.close()

        return True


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
        connection = sqlite3.connect(self.file_path)
        cursor = connection.cursor()

        cursor.execute("SELECT * FROM data")

        rows = cursor.fetchall()

        for row in rows:
            print(row)

        connection.close()

q = Repo("C:\\Users\\hoita\\PycharmProjects\\queue_manger\\repos", "online")

q.add_to_file(1, "itai", time.time())
time.sleep(0.5)
q.add_to_file(2, "hana", time.time())
time.sleep(0.5)
q.add_to_file(4,"mama", time.time())
time.sleep(0.5)
q.add_to_file(6, "abba", time.time())

print(q.pop_from_file())
print(q.pop_from_file())
print(q.pop_from_file())
print(q.pop_from_file())

q.see_file()

q.add_to_file(5, "abba", time.time())

q.see_file()
