import argparse
import logging
import os
from dataclasses import dataclass
import math
import stat
from datetime import datetime
import random
import smtplib
from email.mime.text import MIMEText
import json
import base64
import filetype
import subprocess

from flask import Flask, request, redirect, url_for, render_template, send_file, jsonify
from werkzeug.utils import send_from_directory

app = Flask(__name__)
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
if os.path.exists(f"{BASE_DIR}/static/manifest.json"):
    VERSION = json.loads(open(f"{BASE_DIR}/static/manifest.json", "r").read())["version"]
VERSION = 0
INCREMENT_VERSION = False

@dataclass
class NanoContent:
    value: str
    pretty_render: bool

    def __init__(self, value, pretty_render=True):
        self.value = value
        self.pretty_render = pretty_render

@dataclass
class TerminalLine:
    input: str
    output: str
    num: int
    path: str
    pretty_render: bool

    def __init__(self, input: str, output: str, num: int, path="/", pretty_render=True):
        self.input = input
        self.output = output
        self.num = num
        self.path = path
        self.pretty_render = pretty_render

def increment_counter():
    while os.path.exists(f'{BASE_DIR}/visits.lock'):
        pass
    with open(f'{BASE_DIR}/visits.lock', 'w') as f:
        f.write('lock')
    with open(f'{BASE_DIR}/visits.txt', 'r') as f:
        visits = int(f.read())
    with open(f'{BASE_DIR}/visits.txt', 'w') as f:
        f.write(str(visits + 1))
    os.remove(f'{BASE_DIR}/visits.lock')

def get_visits():
    with open(f'{BASE_DIR}/visits.txt', 'r') as f:
        return int(f.read())

def parseFile(filename: str):
    filename = BASE_DIR + "/" + filename
    with open(filename, 'r') as f:
        return f.read()

last_message = {}
pretty_extensions = [".txt"]
text_display_types = ["cat", "nano", "tilde", "man"]

def getManifest(dir_path):
    manifest = {}
    manifest['name'] = dir_path.split('/')[-1]
    if dir_path == 'static/home':
        manifest['name'] = ''
    manifest['is_dir'] = os.path.isdir(f"{BASE_DIR}/{dir_path}")
    permissions = 7 & os.lstat(f"{BASE_DIR}/{dir_path}").st_mode
    manifest['read'] = permissions >= 4
    manifest['write'] = (permissions % 4) >= 2
    manifest['execute'] = (permissions % 2) >= 1
    if manifest['is_dir']:
        content = {}
        for file in os.listdir(f"{BASE_DIR}/{dir_path}"):
            if file.endswith(".raw"):
                os.remove(f"{BASE_DIR}/{dir_path}/{file}")
                continue
            content[file] = getManifest(f"{dir_path}/{file}")
    else:
        content = ''
        type = filetype.guess(f"{BASE_DIR}/{dir_path}")
        if type is None:
            file_output = subprocess.run(f"file -b {BASE_DIR}/{dir_path}", shell=True, stdout=subprocess.PIPE).stdout.decode('utf-8')
            if "text" in file_output:
                manifest['type'] = 'text'
            else:
                manifest['type'] = 'data'
        elif type is None:
            manifest['type'] = 'text'
        else:
            manifest['type'] = type.mime.split('/')[0]
            manifest['full_type'] = type.mime
        if manifest['type'] == 'text':
            manifest['pretty_render'] = any([dir_path.endswith(extension) for extension in pretty_extensions])
    manifest['content'] = content
    return manifest

os.makedirs(f"{BASE_DIR}/static/home/bin", exist_ok=True)
for file in os.listdir(f"{BASE_DIR}/static/bin"):
    with open(f"{BASE_DIR}/static/bin/{file}", 'r') as f:
        content = f.read()
    content = list(content)
    chars = set(content)
    freqs = sorted([(key, content.count(key)) for key in chars], key=lambda u: u[1], reverse=True)
    encoding = {tup[0]: i for i, tup in enumerate(freqs)}
    with open(f"{BASE_DIR}/static/home/bin/{file}", 'wb') as f:
        f.write(len(encoding).to_bytes(1))
        for i in range(len(encoding)):
            f.write(ord(freqs[i][0]).to_bytes(1))
        for char in content:
            f.write(encoding[char].to_bytes(1))
    os.chmod(f"{BASE_DIR}/static/home/bin/{file}", 0o775)
manifest = getManifest("static/home")
manifest["version"] = VERSION
if INCREMENT_VERSION or (os.path.exists(f"{BASE_DIR}/static/manifest.json") and manifest != json.loads(open(f"{BASE_DIR}/static/manifest.json", "r").read())):
    VERSION += 1
    manifest["version"] = VERSION
with open(f"{BASE_DIR}/static/manifest.json", 'w') as f:
    f.write(json.dumps(manifest))

def send_email(subject, message, sender="ehren.collins@gmail.com", recipients=["ehren.collins@gmail.com"]):
    msg = MIMEText(message)
    msg['Subject'] = subject
    msg['From'] = sender
    msg['To'] = ', '.join(recipients)
    with smtplib.SMTP_SSL('smtp.gmail.com', 465) as smtp_server:
        with open(f"{BASE_DIR}/app_pass.secret", 'r') as f:
            smtp_server.login(sender, f.read())
        smtp_server.sendmail(sender, recipients, msg.as_string())

@app.route("/api/contact")
def contact():
    global last_message
    name = request.args.get('name')
    email = request.args.get('email')
    website = request.args.get('website')
    message = request.args.get('message')
    start_time = datetime.fromisoformat(request.args.get('start_time'))
    if not name or not email or not message or not start_time:
        return jsonify({"error": "Missing required field"}), 400
    now = datetime.now()
    if website or (now - start_time).total_seconds() <= 1:
        return jsonify({"error": "You are a bot"}), 404
    if request.remote_addr in last_message and (now - last_message[request.remote_addr]).total_seconds() < 24 * 60 * 60:
        return jsonify({"error": "Contact form has recently been submitted from this ip.  Please try again later"}), 401
    last_message[request.remote_addr] = now
    send_email(f"Message from {name} - {email}", message)
    return "OK", 200

@app.route("/api/version")
def get_version():
    return jsonify(VERSION), 200

@app.route("/api/high-score", methods=['POST'])
def update_high_score():
    try:
        game = request.args.get("game")
        score = int(request.args.get("score"))
        lock = f"{BASE_DIR}/high_scores/{game}.lock"
        file = f"{BASE_DIR}/high_scores/{game}.txt"
        while os.path.exists(lock):
            pass
        with open(lock, 'w') as f:
            f.write("lock")
        if not os.path.exists(file):
            top_10 = []
        else:
            with open(file, 'r') as f:
                top_10 = sorted([int(line) for line in f.read().split('\n') if line], reverse=True)[:10]
        top_10 = sorted(top_10 + [score], reverse=True)[:10]
        with open(file, 'w') as f:
            f.write('\n'.join([ str(s) for s in top_10]))
        os.remove(lock)
        return "success", 200
    except Exception as e:
        return f"error: {e}", 404

@app.route("/api/high-score", methods=['GET'])
def get_high_score():
    try:
        game = request.args.get("game")
        file = f"{BASE_DIR}/high_scores/{game}.txt"
        if not os.path.exists(file):
            top_10 = []
        else:
            with open(file, 'r') as f:
                top_10 = sorted([int(line) for line in f.read().split('\n') if line], reverse=True)[:10]
        return jsonify(top_10), 200
    except Exception as e:
        return f"error: {e}", 404


@app.route("/crash", methods=['GET'])
def crash():
    pass

@app.route("/pages/random-stuff/hosting/hosting.txt", methods=['GET'])
def get_hosting():
    if not request.args.get("display_type") == 'cat':
        return get_page('pages/random-stuff/hosting/hosting.txt')
    lines = [{'input': "cat hosting.txt", 'output_path': '/pages/random-stuff/hosting/hosting.txt', 'num':0, 'path':"/pages/random-stuff/hosting", 'pretty_render': True}, {'input': "ssh root@ken fastfetch", 'output_path': '/pages/random-stuff/hosting/fastfetch.txt', 'num':1, 'path':"/pages/random-stuff/hosting", 'pretty_render': True}]
    return render_template('terminal.html', visits=get_visits(), path='/pages/random-stuff/hosting', lines=lines)

@app.route("/pages/about/contact/contact.txt", methods=['GET'])
def get_contact_page():
    path = '/pages/about/contact/contact.txt'
    return render_template('contact.html', visits=get_visits(), file=path, start_time=str(datetime.now())), 200

def render_text_file(path, display_type, exit_code=200):
    path = '/' + path
    directory_path = '/'.join(path.split('/')[:-1])
    page = path.split("/")[-1]
    if display_type == 'cat':
        lines = [{'input': f"cat {page}", 'output_path': path, 'num': 0, 'path': directory_path,'pretty_render': True}]
        return render_template('terminal.html', visits=get_visits(), path=directory_path,lines=lines), exit_code
    elif display_type == 'nano':
        return render_template('nano.html', visits=get_visits(), file=path), exit_code
    elif display_type == 'nano-edit':
        return render_template('nano-edit.html', visits=get_visits(), file=path), exit_code
    elif display_type == 'man':
        lines = [{'input':f"man {'.'.join(page.split('.')[:-1])}", 'output_path': path, 'num':0, 'path': directory_path, 'pretty_render': True}]
        return render_template('terminal.html', visits=get_visits(), path=directory_path,lines=lines), exit_code
    elif display_type == 'tilde':
        return render_template('tilde.html', visits=get_visits(), file=path), exit_code
    elif display_type == 'tilde-edit':
        return render_template('tilde-edit.html', visits=get_visits(), file=path), exit_code
    else:
        display_type = random.sample(text_display_types, 1)[0]
        return render_text_file('.misc/404.txt',display_type, exit_code=404)

def render_directory(path):
    path = '/' + path
    return render_template('terminal.html', visits=get_visits(), path=path, lines=[]), 200

def render_executable(path, execution_type):
    name = path.split('/')[-1]
    if os.path.exists(f"{BASE_DIR}/high_scores/{name}.txt"):
        with open(f"{BASE_DIR}/high_scores/{name}.txt", 'r') as f:
            split = f.read().split('\n')
        high_scores = []
        for s in split:
            if s:
                high_scores.append(int(s))
    else:
        high_scores = []
    return render_template('executable.html', js_file=path, high_scores=high_scores)

@app.route('/<path:path>', methods=['GET'])
def get_page(path):
    if "display_type" in request.args:
        return render_text_file(path, request.args.get('display_type', default='cat'))
    elif "execution_type" in request.args:
        return render_executable(path, request.args.get('execution_type', default='js'))
    else:
        return render_directory(path)


@app.route('/', methods=['GET'])
def get_home():
    lines = [{'input':"neofetch", 'output_path': f"/home.txt", 'num':0, 'path': "/", 'pretty_render': True}]
    increment_counter()
    return render_template('terminal.html', visits=get_visits(), path='/', lines=lines), 200

@app.after_request
def configure_cache(response):
    if request.path.endswith((".js", ".css")):
        response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate"
        response.headers.pop("Expires", None)

    return response

# Favicon generated with https://text-to-svg.com/ and https://boxy-svg.com/
if __name__ == '__main__':
    try:
        os.remove('visits.lock')
    except Exception as e:
        pass
    os.makedirs(f"{BASE_DIR}/high_scores", exist_ok=True)
    if not os.path.exists("visits.txt"):
        with open(f"{BASE_DIR}/visits.txt", "w") as f:
            f.write("0")
    print(f"Current version: {VERSION}")
    app.run(host='0.0.0.0', port=5000,debug=False)

# TODO
# Fix cating things with images
# Fix tilde with images
# Fix uploaded file types
# Fix upload cancelling uploads
# Fix reset from user made directories
# Make website look more appealing to google indexing
