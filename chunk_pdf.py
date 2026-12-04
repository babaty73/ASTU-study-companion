
from llama_index.core import SimpleDirectoryReader
from llama_index.core.node_parser import SentenceSplitter

# 1. Load the PDF
documents = SimpleDirectoryReader(
    input_dir="./data"
).load_data()

# 2. Configure the chunking process
splitter = SentenceSplitter(
    chunk_size=512,
    chunk_overlap=50
)

# 3. Split documents into chunks
nodes = splitter.get_nodes_from_documents(documents)

# 4. Inspect the results
print("Total original documents:", len(documents))
print("Total chunks created:", len(nodes))

print("\n--- First Chunk ---")
print(nodes[0].text)

print("\n--- First Chunk Metadata ---")
print(nodes[0].metadata)
