from repo import QueueRepo, HistoryRepo
import time
from SingleQueue import SingleQueue


class Service:
    def __init__(self, folder, data_table, data_insert, history_max=1000000, priority_list=None):
        if history_max < 0:
            raise "history capacity cant be negative"

        self.serial_id = 0
        self.priority_list = priority_list
        self.folder = folder
        self.queues_list = []

        if priority_list is None or len(priority_list) == 0:
            self.priority_list = ["normal"]

        for i in range(len(self.priority_list)):
            priority = self.priority_list[i]
            self.queues_list.append(QueueRepo(folder, priority, data_table, data_insert))
        self.history = HistoryRepo(folder, "history", data_table, data_insert, history_max)
        print("completed building service")

    def add_queue(self, name, priority):
        def find_priority_queue(q_priority):
            for i in range(len(self.priority_list)):
                if self.priority_list[i] == q_priority:
                    return i
            return -1

        queues_list_index = find_priority_queue(priority)
        self.serial_id += 1
        queue = SingleQueue(self.serial_id , name, time.time())

        accepted = self.queues_list[queues_list_index].add_to_file(queue)

        if not accepted:
            raise "error: cannot add to line"

        #statistics = return_avarage_wating_time()
        statistics = 0
        return self.serial_id, statistics


    def serve_queue(self):
        def find_first_queue():
            for i in range(len(self.priority_list)):
                if not self.queues_list[i].is_empty():
                    return i
            return -1

        index = find_first_queue()
        curr_line = self.queues_list[index].pop_from_file()
        to_history = SingleQueue(curr_line[0], curr_line[1], curr_line[2])
        to_history.set_serve_time(serve_time=time.time())
        self.history.add_to_file(to_history)
        return curr_line[0], curr_line[1]


    def show_line(self):
        for i in range(len(self.priority_list)):
            priority_name = self.priority_list[i]
            repo = self.queues_list[i]
            print(f"{priority_name} queue:")
            repo.see_file()
            print()



from queue_tables import history_table, history_insert

serv = Service("C:\\Users\\hoita\\PycharmProjects\\queue_manger\\repos",
               history_table, history_insert, 100, ["online", "real", "normal"])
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