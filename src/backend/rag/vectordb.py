### Build Index

import os
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_community.document_loaders import WebBaseLoader
from langchain_chroma import Chroma
from .llm import get_embeddings

### from langchain_cohere import CohereEmbeddings

# Set embeddings
embd = get_embeddings(os.environ["EMBEDDING_MODEL"])


# Docs to index
urls = [
    "https://lilianweng.github.io/posts/2023-06-23-agent/",
    "https://lilianweng.github.io/posts/2023-03-15-prompt-engineering/",
    "https://lilianweng.github.io/posts/2023-10-25-adv-attack-llm/",
]

# Load
docs = [WebBaseLoader(url).load() for url in urls]
docs_list = [item for sublist in docs for item in sublist]

# Split
text_splitter = RecursiveCharacterTextSplitter.from_tiktoken_encoder(
    chunk_size=500, chunk_overlap=0
)
doc_splits = text_splitter.split_documents(docs_list)

# persist directory
persist_directory = "./chroma_db"

# check if the directory exists
if os.path.exists(persist_directory):
    print("✅ Chroma DB already exists, loading...")
    vectorstore = Chroma(
        persist_directory=persist_directory,
        collection_name="rag-chroma",
        embedding_function=embd
    )
else:
    print("🆕 Building Chroma DB...")
    vectorstore = Chroma.from_documents(
        documents=doc_splits,
        embedding=embd,
        collection_name="rag-chroma",
        persist_directory=persist_directory
    )

# get retriever
retriever = vectorstore.as_retriever()