from repo import QueueRepo, HistoryRepo
import time

class Service:
    def __init__(self, folder, history_max=1000000, priority_list=None):
        if history_max < 0:
            raise "history capacity cant be negative"

        self.serial_id = 0
        self.priority_list = priority_list
        self.folder = folder
        self.queues = []

        if priority_list is None or len(priority_list) == 0:
            self.priority_list = ["normal"]

        for i in range(len(self.priority_list)):
            priority = self.priority_list[i]
            self.queues.append((QueueRepo(folder, priority)))

        self.history = HistoryRepo(folder, "history", history_max)
        print("completed building service")

    def add_queue(self, name, priority):
        def find_priority_queue(q_priority):
            for i in range(len(self.priority_list)):
                if self.priority_list[i] == q_priority:
                    return i
            return -1

        queue_index = find_priority_queue(priority)
        self.serial_id += 1
        accepted = self.queues[queue_index].add_to_file([self.serial_id, name, time.time()])

        if not accepted:
            raise "error: cannot add to line"

        #statistics = return_avarage_wating_time()
        statistics = 0
        return self.serial_id, statistics

    def serve_queue(self):
        def find_first_queue():
            for i in range(len(self.priority_list)):
                if not self.queues[i].is_empty():
                    return i
            return -1

        index = find_first_queue()
        curr_line = self.queues[index].pop_from_file()
        self.history.add_to_file([curr_line[0], curr_line[1], curr_line[2], time.time()])
        return curr_line[0], curr_line[1]

    def show_line(self):
        for i in range(len(self.priority_list)):
            priority_name = self.priority_list[i]
            repo = self.queues[i]
            print(f"{priority_name} queue:")
            repo.see_file()
            print()

# serv = Service("C:\\Users\\hoita\\PycharmProjects\\queue_manger\\repos", 100, ["online", "real", "normal"])
# serv.show_line()
# serv.add_queue("itai5", "normal")
# serv.show_line()
# serv.add_queue("itai", "online")
# serv.add_queue("itai2", "online")
# serv.add_queue("itai3", "real")
# serv.add_queue("itai4", "real")
# serv.show_line()
# for j in range(5):
#     serv.serve_queue()
#     serv.show_line()
#     print()
