import json
import os.path as path
import pprint
from django.shortcuts import HttpResponse
from django.http import FileResponse, StreamingHttpResponse
from django.shortcuts import render
from django.core.handlers.wsgi import WSGIRequest
from rag.graph import app
from rag.rag import format_docs

def cros(response: HttpResponse):
    response.headers["Access-Control-Allow-Origin"] = "*"
    response.headers["Access-Control-Allow-Methods"] = "POST, GET, OPTIONS, DELETE"
    response.headers["Access-Control-Max-Age"] = "3600"
    response.headers["Access-Control-Allow-Headers"] = "*"
    return response

# Create your views here.
def index(request: WSGIRequest):
    # Render the HTML template index.html with the data in the context variable.
    return HttpResponse(json.dumps('test'), content_type='application/json')


def question(request: WSGIRequest):
    if request.method == 'OPTIONS' or request.method == 'GET':
        return cros(HttpResponse(''))
    inputs = json.loads(request.body.decode('utf-8'))
    
    def generate():
        final_value = None
        for output in app.stream(inputs):
            for key, value in output.items():
                line = {
                    "node": key,
                    "value": value["question"] if key == "transform_query" else format_docs(value["documents"])
                }
                yield json.dumps(line) + "\n"
            # Keep track of the last value
            final_value = value
    
        # Only yield final result if we had any outputs
        if final_value:
            yield json.dumps({
                "question": final_value["question"],
                "generation": final_value["generation"]
            }) + "\n"

    response = StreamingHttpResponse(generate(), content_type='application/json')
    response['X-Accel-Buffering'] = 'no'
    return cros(response)