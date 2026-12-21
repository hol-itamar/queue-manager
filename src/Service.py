from repo import QueueRepo, HistoryRepo
import time
from SingleQueue import SingleQueue
from measurement import average_waiting_time_of_n
from settings import priority_list, database_table, database_insert, history_max, max_capacity

class Service:
    def __init__(self, folder="", average_size=10):
        # todo::finish edge cases

        if history_max < 0:
            raise Exception(f"history capacity can't be negative, it received: {history_max}")
        if type(history_max) != int:
            raise Exception(f"history max must be int type, it received: {type(history_max)}")
        if average_size <= 0:
            raise Exception(f"average size of waiting time must be positive, it received: {average_size}")
        if type(average_size) != int:
            raise Exception(f"average size must be int type, it received: {type(average_size)}")

        self.serial_id = 0
        self.counter = 0
        self.max_capacity =max_capacity
        self.priority_list = priority_list
        self.folder = folder
        self.queues_list = []
        self.average_size = average_size

        if priority_list is None or len(priority_list) == 0:
            self.priority_list = ["normal"]

        for i in range(len(self.priority_list)):
            priority = self.priority_list[i]
            self.queues_list.append(QueueRepo(folder, priority, database_table, database_insert))

        for queue in self.queues_list:
            self.counter += queue.count_rows()
        self.history = HistoryRepo(folder, "history", database_table, database_insert, history_max)
        print("completed building service")


    def __create_queue(self, join_id, name, join_time, endtime=None):
        return SingleQueue(join_id, name, join_time, endtime)


    def add_queue(self, name, priority=None):
        """

        :param name:
        :param priority:
        :return:
        """
        if self.counter >= self.max_capacity:
            raise "sorry! the line is full, you can't be added to the line"

        def find_priority_queue(q_priority):
            for i in range(len(self.priority_list)):
                if self.priority_list[i] == q_priority:
                    return i
            return -1

        queues_list_index = find_priority_queue(priority)
        self.serial_id += 1
        queue = self.__create_queue(self.serial_id , name, time.time())

        accepted = self.queues_list[queues_list_index].add_to_file(queue)

        if not accepted:
            raise "error: cannot add to line"

        queues = self.history.get_n_latest(self.average_size)
        times = [(queues[i][3], queues[i][4]) for i in range(len(queues))]
        statistics = average_waiting_time_of_n(times)

        self.counter += 1

        return self.serial_id, self.priority_list[queues_list_index], statistics, queue.get_joined_at(), self.counter


    def serve_queue(self):
        """

        :return: (line_id, name)
        """
        def find_first_queue():
            for i in range(len(self.priority_list)):
                if not self.queues_list[i].is_empty():
                    return i
            return -1

        index = find_first_queue()

        curr_line = (self.queues_list[index].pop_from_file())
        if not curr_line:
            return None, None, None, None, None

        queue = self.__create_queue(curr_line[1], curr_line[2], curr_line[3], time.time())
        self.history.add_to_file(queue)
        self.counter -= 1
        return queue.get_id(), queue.get_name(), priority_list[index], queue.get_joined_at(), queue.get_serve_time()


    def get_line(self):
        header_list = []
        queue = []
        lines = []
        for i in range(len(self.priority_list)):
            priority_name = self.priority_list[i]
            repo = self.queues_list[i]
            header_list.append(f"{priority_name}:")
            queue.append(repo.get_file())

            lines.append({"priority": priority_name, "tickets": repo.get_file()})

        return lines

    def get_priority_list(self):
        return self.priority_list

    def get_max_capacity(self):
        return self.max_capacity

    def get_history(self, count):
        return self.history.get_n_latest(count)
