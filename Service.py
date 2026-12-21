from repo import QueueRepo, HistoryRepo
import time
from Ticket import Ticket
from measurement import average_waiting_time_of_n
from settings import priority_list, database_table, database_insert, history_max, max_capacity




class Service:

    def __init__(self, folder="", average_size=10):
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


    @staticmethod
    def __create_ticket(join_id, name, join_time, endtime=None):
        return Ticket(join_id, name, join_time, endtime)


    def add_ticket(self, name, priority=None):
        """

        :param name:
        :param priority:
        :return: id, priority, waiting time average, time of joining,
        """
        if self.counter >= self.max_capacity:
            raise "sorry! the line is full, you can't be added to the line"

        def find_priority_queue(q_priority):
            for i in range(len(self.priority_list)):
                if self.priority_list[i] == q_priority:
                    return i
            return -1

        def add_ticket_to_queue(queue, push_ticket):
            return queue.add_to_file(push_ticket)

        def compute_waiting_time(number_of_samples):
            tickets = self.history.get_n_latest(self.average_size)
            times = [(tickets[i][3], tickets[i][4]) for i in range(len(tickets))]
            return average_waiting_time_of_n(times)


        queues_list_index = find_priority_queue(priority)
        self.serial_id += 1

        ticket = self.__create_ticket(self.serial_id , name, join_time=time.time())

        accepted = add_ticket_to_queue(self.queues_list[queues_list_index], ticket)

        if not accepted:
            raise "error: cannot add to line"

        statistics = compute_waiting_time(self.average_size)

        self.counter += 1

        return self.serial_id, self.priority_list[queues_list_index], statistics, ticket.get_joined_at(), self.counter


    def serve_queue(self):
        """
        :return: id, name, priority, time of joining, serving time
        """
        def find_first_queue():
            for i in range(len(self.priority_list)):
                if not self.queues_list[i].is_empty():
                    return i
            return -1

        def add_to_history(history_ticket):
            self.history.add_to_file(history_ticket)
            self.counter -= 1
            return history_ticket.get_id(), history_ticket.get_name(), priority_list[
                index], history_ticket.get_joined_at(), history_ticket.get_serve_time()


        index = find_first_queue()

        next_ticket = (self.queues_list[index].pop_ticket())

        if not next_ticket:
            return None, None, None, None, None

        ticket = self.__create_ticket(join_id=next_ticket[1], name=next_ticket[2],
                                      join_time=next_ticket[3], endtime=time.time())

        return add_to_history(ticket)


    def get_line(self):
        queues = []

        for i in range(len(self.priority_list)):

            priority_name = self.priority_list[i]
            repo = self.queues_list[i]

            queues.append({"priority": priority_name, "tickets": repo.get_file()})

        return queues


    def get_priority_list(self):
        return self.priority_list


    def get_max_capacity(self):
        return self.max_capacity


    def get_history(self, count):
        return self.history.get_n_latest(count)



