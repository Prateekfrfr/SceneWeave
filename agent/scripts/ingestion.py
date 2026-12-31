import os
from dotenv import load_dotenv
from langchain_community.document_loaders import TextLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_chroma import Chroma
from langchain_huggingface import HuggingFaceEndpointEmbeddings

load_dotenv()

# 1. Load
# Assuming the script is run from the root directory or adjust path accordingly
txt_path = "assets/script.txt"
if not os.path.exists(txt_path):
    # Fallback for if run from inside scripts/
    txt_path = "../assets/script.txt"

# Ensure the file exists or handle gracefully if this is just a template
if os.path.exists(txt_path):
    loader = TextLoader(txt_path)
    docs = loader.load()

    # 2. Split
    splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=200)
    splits = splitter.split_documents(docs)

    # 3. Embed & Store
    # Using HuggingFace Inference API
    embeddings = HuggingFaceEndpointEmbeddings(
        huggingfacehub_api_token=os.getenv("HUGGINGFACE_API_TOKEN"),
        model="sentence-transformers/all-MiniLM-L6-v2" # Standard small model
    )

    persist_directory = "chroma_db"

    vectorstore = Chroma.from_documents(
        documents=splits,
        embedding=embeddings,
        persist_directory=persist_directory,
        collection_name="script-helper"
    )

    print(f"Ingested {len(splits)} chunks from {txt_path} into Chroma collection 'script-helper' at '{persist_directory}'.")
else:
    print(f"File not found: {txt_path}. Please place your script text file there.")