"""
Synapse — a self-architecting multi-agent orchestrator.
Usage: python main.py "your task here" [--iterations N]
"""
import argparse
from src.orchestrator import run

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("task", type=str, help="The task for the agent swarm to accomplish")
    parser.add_argument("--iterations", type=int, default=3)
    args = parser.parse_args()

    run(args.task, max_iterations=args.iterations)
