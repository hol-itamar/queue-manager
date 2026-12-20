from repo import QueueRepo, HistoryRepo
import time
from SingleQueue import SingleQueue
from measurement import average_of_n

class Service:
    def __init__(self, folder, data_table, data_insert, priority_list=None, history_max=1000000, average_size=10):
        if history_max < 0:
            raise "history capacity cant be negative"

        self.serial_id = 0
        self.priority_list = priority_list
        self.folder = folder
        self.queues_list = []
        self.average_size = average_size

        if priority_list is None or len(priority_list) == 0:
            self.priority_list = ["normal"]

        for i in range(len(self.priority_list)):
            priority = self.priority_list[i]
            self.queues_list.append(QueueRepo(folder, priority, data_table, data_insert))
        self.history = HistoryRepo(folder, "history", data_table, data_insert, history_max)
        print("completed building service")

    def add_queue(self, name, priority=None):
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

        queues = self.history.get_n_latest(self.average_size)
        statistics = average_of_n(queues)

        return self.serial_id, statistics


    def serve_queue(self):
        def find_first_queue():
            for i in range(len(self.priority_list)):
                if not self.queues_list[i].is_empty():
                    return i
            return -1

        def add_to_history(to_history):
            if not to_history:
                return
            to_history.set_serve_time(serve_time=time.time())
            self.history.add_to_file(to_history)

        index = find_first_queue()

        curr_line = self.queues_list[index].pop_from_file()
        if not curr_line:
            return None

        queue = SingleQueue(curr_line[1], curr_line[2], curr_line[3])
        add_to_history(queue)

        return curr_line[1], curr_line[2]


    def show_line(self):
        for i in range(len(self.priority_list)):
            priority_name = self.priority_list[i]
            repo = self.queues_list[i]
            print(f"{priority_name} queue:")
            repo.see_file()
            print()