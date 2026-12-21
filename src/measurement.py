from repo import Repo

def average_waiting_time_of_n(times):
    if times is None or len(times) <= 0:
        return None

    sum_of_waiting_time = 0

    for i in range(len(times)):
        curr_waiting_time = times[i][1] - times[i][0]
        sum_of_waiting_time += curr_waiting_time

    return sum_of_waiting_time / len(times)
