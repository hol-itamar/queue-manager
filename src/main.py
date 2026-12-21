from fastapi import FastAPI, HTTPException
from Service import Service
from pydantic import BaseModel

folder = "/data"
service = Service(folder)
app = FastAPI()


@app.get("/api/health")
async def check_health():
    return {"status": "ok"}


@app.get("/api/settings")
async def get_settings():
    return {"priorities": service.get_priority_list(),
             "max_capacity": service.get_max_capacity()}


class Ticket(BaseModel):
    name: str
    priority: str

@app.post("/api/queue")
async def post_queue(ticket: Ticket):
    line_id, priority, estimated_waiting_time, joined_at, position = service.add_ticket(ticket.name, ticket.priority)
    return {"ticket": {"id": line_id, "name": ticket.name, "priority": priority, "joined_at": joined_at},
            "position": position, "average_wait_seconds": estimated_waiting_time}


@app.get("/api/queue")
async def get_line():
    lines = service.get_line()
    return lines


@app.post("/api/queue/serve")
async def serve():
    def queue_is_none(line_id_check):
        return line_id_check is None

    line_id, name, priority, joined_at, ended_at = service.serve_queue()
    if queue_is_none(line_id):
        raise HTTPException(status_code=404, detail="Nobody is waiting")

    return {"id": line_id,"name": name, "priority": priority, "joined_at": joined_at,
            "ended_at": ended_at, "outcome": "served", "wait_seconds": ended_at - joined_at}

@app.get("/api/history")
async def get_history(limit: int):
    history = service.get_history(limit)
    return history