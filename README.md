# README queue-manager

## Contents

* **the-site**
  - the site is running on this address: https://queue-manager-five.vercel.app/join
 
    
* **Overview**
  - the program is classic queue management system, its add people to the line and call them according to the established rules
  - as for now, the program is a queue of people, it can be uses as people queue, it is not message broker, but it can be converted to one without much effort 


* **Getting Started**
  - for now, it doesn't need anything.
  - If the sites are not connected:<br /> 1. You need to connect to fly.io, link the repository, create a volume, and deploy a version. <br />2. Connect the repository to Vercel.


* **premise**
  - the task talked about people queue, not a message broker
    

* **Design choices**
    - file selection:
    the file we use in this assignment is *SQLite*, it chosen because in the 
    queue we read a write a lot of single queues also we want parallel user to be 
    able to serve a queue (servicers) and to be added to the queue (customers), and if the site is collapse the line and the
    history is kept safe, for this assignment with resealable traffic is enough 
  - repo class get for its functions only tickets, because it will be much easier according to modularity to change the ticket 
    structure if needed, only thing need changing is the table and the insertion string.
  - for this task the system.py is .py type because it was comfortable to me to work with, 
    the website needs to deploy only once so it's not important in the future needed to be changed to .env file ()
  - serial.id is int type and have 4,294,967,296 possibilities, it's ok to not reset it for this 2-day task.


* **Detailed Usage**
  - the modules: 
  1. API: responsible for getting and returning requests (mainly queue from the user)
  2. Service: responsible for the logical gates and connecting all the other modules
  3. repo: reading and writing to files
  4. measurement: statistics of past queue

  - how it works: the api get the request send it to the service layer the handle the logic and sent the ticket to the repo module
  that read and write from the queue file, when poping return the right ticket to service, in his turn return the
  required data to the api 
  - the system able to:
    - For customers:
        - Get a ticket: enter a name and choose a line, online or real.
        - See their ticket number, their place in line and the recent average wait.
        - Watch their place update by itself, and see "It's your turn" when they're called.
        - Joining is refused when the line is full (limit: 100 people across all lines).

        - For staff 
          - See every line live, in priority order, with each person's number, name, join time and how long they've waited so far.
          - Call next: serves the first person in the highest-priority line that isn't empty, first come first served inside a line. Press N as a keyboard shortcut.
          - A big "Now serving" display with the number, the name, the line and the time waited.
          - See the people waiting against the limit, and a small trend of how many were waiting over the last few minutes.
          - Long waits are highlighted (more than 1.5 times the recent average).

        - the History screen
          - Totals: waiting now, served, and the recent average wait (the last 10 served).
          - A bar chart of the wait time for each person served, with an average line.
          - The full history table with paging and a filter.
          - Export to CSV.

* **Developer info**
  - Important Components
    - layout:
      
      requesting [main.py (api)] -> processing [service.py] -> read/write [repo]<br />
        returning [repo.py (api)] -> processing [service.py] -> receive [main.py (api)]
    
  - Limitations and known issues:
    - Currently, anyone can provide a service without needing to identify themselves; this requires a change.
    - Furthermore, if a queue entry is not handled correctly, it is discarded and marked as completed. The system needs an option to return an item to the queue. 
    - the sqlite file cannot save datetime type for now is only time type, for this 2-day task is acceptably, can be changed later
    

* **future Feature**
  - adding password to the service section
  - customer can remove them self from queue, the history will have line for "why the queue closed?" with "served" and "abandoned".
  - can measure how much time the customer spend waiting until he abandoned the line 
  - special services for specific priory line (for online queue for example)
  - adding option to return the ticket to line, if needed or not handled

## Supporting Documentation

Besides a `README.md`, check https://docs.fly.io/ and https://vercel.com/docs to more about the sites the project hosted on
