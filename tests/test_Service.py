from Service import Service

def test1():
    from settings import database_table, database_insert

    serv = Service("C:\\Users\\hoita\\PycharmProjects\\queue_manger\\data",
                   database_table, database_insert, ["online", "real", "normal"], 100, 5)

    serv.show_line()
    serv.add_queue("itai5", "normal")
    serv.show_line()
    serv.add_queue("itai", "online")
    serv.add_queue("itai2", "online")
    serv.add_queue("itai3", "real")
    serv.add_queue("itai4", "real")
    serv.show_line()
    for j in range(5):
        serv.serve_queue()
        serv.show_line()
        print()

    expected = """
    online file built successfully
    real file built successfully
    normal file built successfully
    history file built successfully
    completed building service
    online queue:
    
    real queue:
    
    normal queue:
    
    online queue:
    
    real queue:
    
    normal queue:
    (1, 1, 'itai5', 1797788361.8952801, 0)
    
    online queue:
    (1, 2, 'itai', 1797788361.9083188, 0)
    (2, 3, 'itai2', 1797788361.916367, 0)
    
    real queue:
    (1, 4, 'itai3', 1797788361.9285247, 0)
    (2, 5, 'itai4', 1797788361.9345243, 0)
    
    normal queue:
    (1, 1, 'itai5', 1797788361.8952801, 0)
    
    online queue:
    (2, 3, 'itai2', 1797788361.916367, 0)
    
    real queue:
    (1, 4, 'itai3', 1797788361.9285247, 0)
    (2, 5, 'itai4', 1797788361.9345243, 0)
    
    normal queue:
    (1, 1, 'itai5', 1797788361.8952801, 0)
    
    
    online queue:
    
    real queue:
    (1, 4, 'itai3', 1797788361.9285247, 0)
    (2, 5, 'itai4', 1797788361.9345243, 0)
    
    normal queue:
    (1, 1, 'itai5', 1797788361.8952801, 0)
    
    
    online queue:
    
    real queue:
    (2, 5, 'itai4', 1797788361.9345243, 0)
    
    normal queue:
    (1, 1, 'itai5', 1797788361.8952801, 0)
    
    
    online queue:
    
    real queue:
    
    normal queue:
    (1, 1, 'itai5', 1797788361.8952801, 0)
    
    
    online queue:
    
    real queue:
    
    normal queue:
    
    """

def test2():
    from settings import database_table, database_insert
    from time import sleep

    serv = Service("C:\\Users\\hoita\\PycharmProjects\\queue_manger\\data",
                   database_table, database_insert, history_max=100, average_size=5)

    serv.add_queue("itai2", "online")

def test3():
    from settings import database_table, database_insert
    from time import sleep

    serv = Service("C:\\Users\\hoita\\PycharmProjects\\queue_manger\\data",
                   database_table, database_insert, history_max=100, average_size=5)

    serv.add_queue("itai1")
    sleep(5)
    serv.serve_queue()
    serv.add_queue("itai2")
    sleep(10)
    serv.serve_queue()
    serv.add_queue("itai3")
    sleep(5)
    serv.serve_queue()
    serv.add_queue("itai4")
    sleep(5)
    serv.serve_queue()
    serv.add_queue("itai5")
    sleep(5)
    serv.serve_queue()

    print(serv.add_queue("itai6"))

    serv.show_line()

def test4_a():
    from settings import database_table, database_insert
    from time import sleep

    serv = Service("C:\\Users\\hoita\\PycharmProjects\\queue_manger\\data")

    serv.add_queue("itai1")
    serv.add_queue("itai2")
    serv.add_queue("itai3")

def test4_b():
    from settings import database_table, database_insert
    from time import sleep

    serv = Service("C:\\Users\\hoita\\PycharmProjects\\queue_manger\\data")

    print(serv.serve_queue())
    print(serv.serve_queue())
    print(serv.serve_queue())
    print(serv.serve_queue())

def test4_c():
    from settings import database_table, database_insert
    from time import sleep

    serv = Service("C:\\Users\\hoita\\PycharmProjects\\queue_manger\\data")

    print(serv.add_queue("itai1"))

def test5():
    from settings import database_table, database_insert
    serv = Service("C:/Users/hoita/PycharmProjects/queue_manger/data")
    print(serv.serve_queue())
    print(serv.serve_queue())
    # print(serv.add_queue("itai1"))

def test6():
    from settings import database_table, database_insert
    serv = Service(5)
test5()
