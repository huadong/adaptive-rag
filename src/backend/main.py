from pprint import pprint
import sys
import os
# Add the parent directory of 'rag' to Python path
#sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),"rag"))

import env
from rag.graph import app

# Run
inputs = {
    # "question": "What player at the Bears expected to draft first in the 2024 NFL draft?"
    "question": "What are the types of agent memory?",
}
for output in app.stream(inputs):
    for key, value in output.items():
        # Node
        pprint(f"Node '{key}':")
        # Optional: print full state at each node
        # for k, v in value.items():
        #     pprint(k, indent=2, width=80, depth=None)
        #     pprint(v, indent=2, width=80, depth=None)
    pprint("\n---\n")

# Final generation
pprint(value["generation"])