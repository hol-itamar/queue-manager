# queue_table = """
#             CREATE TABLE IF NOT EXISTS data (
#                 id INTEGER PRIMARY KEY,
#                 id_temp INTEGER,
#                 name TEXT,
#                 time TIMESTAMP
#             )
#         """
# queue_insert = "INSERT INTO data (id_temp, name, time) VALUES (?, ?, ?)"


history_table = """
                    CREATE TABLE IF NOT EXISTS data (
                        id INTEGER PRIMARY KEY,
                        id_temp INTEGER,
                        name TEXT,
                        start_time TIMESTAMP,
                        end_time TIMESTAMP
                    )
                """

history_insert = "INSERT INTO data (id_temp, name, start_time, end_time) VALUES (?, ?, ?, ?)"