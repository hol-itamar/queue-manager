from src.Service import Service

def test1():
    pass


def test4_a():
    serv = Service("C:\\Users\\hoita\\PycharmProjects\\queue_manger\\data")

    serv.add_ticket("itai1")
    serv.add_ticket("itai2")
    serv.add_ticket("itai3")

def test4_b():
    serv = Service("C:\\Users\\hoita\\PycharmProjects\\queue_manger\\data")

    print(serv.serve_queue())
    print(serv.serve_queue())
    print(serv.serve_queue())
    print(serv.serve_queue())

def test4_c():
    serv = Service("C:\\Users\\hoita\\PycharmProjects\\queue_manger\\data")

    print(serv.add_ticket("itai1"))

def test5():
    serv = Service("C:/Users/hoita/PycharmProjects/queue_manger/data")
    print(serv.serve_queue())
    print(serv.serve_queue())
    # print(serv.add_queue("itai1"))

def test6():
    serv = Service(5)
