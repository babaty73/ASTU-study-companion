
from llama_index.core import SimpleDirectoryReader

# Load PDF documents from the data folder
documents = SimpleDirectoryReader(
    input_dir="./data"
).load_data()

# Display basic information
print("PDF loaded successfully!")
print("Number of document objects:", len(documents))

# Display the first 1000 characters
print("\n--- Extracted Text ---")
print(documents[0].text[:1000])
