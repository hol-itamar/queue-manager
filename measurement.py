from repo import Repo

def average_of_n(queues):
    if queues is None or len(queues) <= 0:
        return None

    sum_of_waiting_time = 0

    for i in range(len(queues)):
        curr_waiting_time = queues[i][4] - queues[i][3]
        sum_of_waiting_time += curr_waiting_time

    return sum_of_waiting_time / len(queues)
