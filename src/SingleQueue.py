
class SingleQueue:
    def __init__(self, id_queue, name, joined_at, time_being_served=-1):
        if joined_at < 0:
            raise Exception(f"time of submission must be positive, the given time is: {joined_at}")
        if name is None or name == "":
            raise Exception("name must be given")

        self._id_queue = id_queue
        self._name = name
        self._joined_at = joined_at
        self._time_being_served = time_being_served

    def get_id(self):
        return self._id_queue

    def get_name(self):
        return self._name

    def get_joined_at(self):
        return self._joined_at

    def get_serve_time(self):
        return self._time_being_served

    def set_serve_time(self, serve_time):
        self._time_being_served = serve_time

    def make_tuple(self):
        return (self._id_queue, self._name , self._joined_at, self._time_being_served)
