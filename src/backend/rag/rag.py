import os
from typing import List
from langchain import hub
from langchain.schema import Document
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser
from .llm import get_llm
from .grader import AnswerGrader, HallucinationGrader, RetrieverGrader

# Question Re-writer
def QuestionRewriter(llm):
    # Prompt
    system = """You a question re-writer that converts an input question to a better version that is optimized \n 
        for vectorstore retrieval. Look at the input and try to reason about the underlying semantic intent / meaning."""
    re_write_prompt = ChatPromptTemplate.from_messages(
        [
            ("system", system),
            (
                "human",
                "Here is the initial question: \n\n {question} \n Formulate an improved question.",
            ),
        ]
    )
    return re_write_prompt | llm | StrOutputParser()

# Post-processing
def format_docs(docs: List[Document]) -> str:
    return "\n\n".join(doc.page_content for doc in docs)

llm = get_llm(os.environ["LLM_MODEL"])

# retrieval grader
retrieval_grader = RetrieverGrader(llm)

# hallucination grader
hallucination_grader = HallucinationGrader(llm)

# answer grader
answer_grader = AnswerGrader(llm)

# query rewriter
question_rewriter = QuestionRewriter(llm)

## Generate

# Prompt
prompt = hub.pull("rlm/rag-prompt")

# Chain
rag_chain = prompt | llm | StrOutputParser()
