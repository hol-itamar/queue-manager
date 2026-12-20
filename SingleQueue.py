
class SingleQueue:
    def __init__(self, id_queue, name, add_time):
        self._id_queue = id_queue
        self._name = name
        self._add_time = add_time
        self._serve_time = -1

    def get_id(self):
        return self._id_queue

    def get_name(self):
        return self._name

    def set_serve_time(self, serve_time):
        self._serve_time = serve_time

    def make_tuple(self):
        return (self._id_queue, self._name , self._add_time, self._serve_time)