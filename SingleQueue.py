
class SingleQueue:
    def __init__(self, id_queue, name="", time_of_submission=-1):
        if time_of_submission < 0:
            raise Exception(f"time of submission must be positive, the given time is: {time_of_submission}")
        if name is None or name == "":
            raise Exception("name must be given")

        self._id_queue = id_queue
        self._name = name
        self._time_of_submission = time_of_submission
        self._time_being_served = -1

    def get_id(self):
        return self._id_queue

    def get_name(self):
        return self._name

    def set_serve_time(self, serve_time):
        self._time_being_served = serve_time

    def make_tuple(self):
        return (self._id_queue, self._name , self._time_of_submission, self._time_being_served)