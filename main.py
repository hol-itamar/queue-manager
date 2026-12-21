import os
import sys
from pathlib import Path

from library.cli import run
from repo import QueueRepo, HistoryRepo
from library.service import LibraryService


def main() -> int:
    data_dir = Path(os.environ.get("LIBRARY_DATA_DIR", "data"))
    service = LibraryService(repo)
    return run(service)


if __name__ == "__main__":
    sys.exit(main())