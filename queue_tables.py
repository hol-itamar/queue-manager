database_table = """
                    CREATE TABLE IF NOT EXISTS data (
                        id INTEGER PRIMARY KEY,
                        id_temp INTEGER,
                        name TEXT,
                        start_time TIMESTAMP,
                        end_time TIMESTAMP
                    )
                """

database_insert = "INSERT INTO data (id_temp, name, start_time, end_time) VALUES (?, ?, ?, ?)"