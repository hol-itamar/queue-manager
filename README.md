modules:
-

- 1. API: responsible for getting and returning requests (mainly queue from the user)
- 2. Service: responsible for the logical gates and connecting all the other modules
- 3. repo: reading and writing to files
- 4. measurement: statistics of past queue

file selection:
the file we use in this assignment is *SQLite*, it chosen because in the 
queue we read a write a lot of single queues also we want parallel user to be 
able to serve a queue (servers) and to be added to the queue (customers), and if the site is collapse the line and the
history is kept safe, for this assignment with resealable traffic is enough 

first requirements of the system:
- 
- customer can add as many queue as he wants (check)
- the queue will have a priority list (for exemple: "online", "real"), The lower the priority, the later the turn will be received. (check)
- the system will save the queue in history with useful data for the measurement module: id, customer id, time for creation, priority, time it was served.(check)
- the line can add up to 1000 people at current time, if someone want to be added he will receive an error. (not)
- the history of the queue for now is changeable (check)
- when costumer is added to the line it will receive a message of being successfully added to queue and id-queue and average waiting time. 
- else he will get error message. (check)

future req:
- customer can remove them self from queue, the history will have line for "why the queue closed?" with "served" and "abandoned",
- can measure how much time the customer spend waiting until he abandoned the line 
- special server for specific priory line (for online queue for example)

problems:
the sqlite cannot save datetime type, for now is only time type, for this 2-day task is acceptably, can be changed later

acknolgment
-
1. repo class get for its functions only tickets, because it will be much easier according to modularity to change the ticket 
    structure if needed, only thing need changing is the table and the insertion string.
2. serial.id is int type and have 4,294,967,296 possibilities, it's ok to not reset it for this 2-day task.


to add:
-
1. a
2. b
3. c
4. c
5. c
6. c
7. c