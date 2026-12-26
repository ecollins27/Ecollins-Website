import * as utils from "./utils.js"
import * as exec from "./exec.js"

export var terminal_input = document.getElementById("terminal_input_0");
var commandHistory = []
var commandHistoryIndex = []

terminal_input.addEventListener("keydown", function(event) {
    if (event.key == "Tab"){
        event.preventDefault();
        var lastAbsolute = utils.getAbsolutePath(terminal_input.value.split(" ").pop());
        var partial = lastAbsolute.split("/").pop();
        lastAbsolute = lastAbsolute.split("/").slice(0, -1).join("/");
        if (!utils.isValid(lastAbsolute)){
            return;
        }
        var objectList = utils.listObjects(lastAbsolute);
        var intersection = null;
        for (let i = objectList.length - 1; i >= 0; i--){
            if (!objectList[i].startsWith(partial)){
                objectList.splice(i, 1);
                continue;
            }
            if (intersection == null){
                intersection = objectList[i];
            } else {
                var index = 0;
                while (index < intersection.length && index < objectList[i].length && intersection[index] == objectList[i][index]){
                    index++;
                }
                intersection = intersection.substring(0, index);
            }
        }
        if (intersection != null){
            terminal_input.value += intersection.substring(partial.length);
        }
    } else if (event.key == "ArrowUp"){
            event.preventDefault();
            if (commandHistoryIndex > 0){
                commandHistoryIndex--;
                terminal_input.value = commandHistory[commandHistoryIndex];
            }
        } else if (event.key == "ArrowDown"){
            event.preventDefault();
            if (commandHistoryIndex < commandHistory.length){
                commandHistoryIndex++;
                terminal_input.value = commandHistoryIndex == commandHistory.length? "":commandHistory[commandHistoryIndex];
            }
        }
});
export const terminal_form = document.getElementById("terminal_form");
export var terminalNum = 0;
var defaultFileDisplay = "";
var text_extensions = [".txt", ".css", ".html", ".js", ".raw", ".py", ".wsgi", ".sh"];

export function setDefaultFileDisplay(dt){
    defaultFileDisplay = dt;
}

var commands = {};
var command_desc = {};

async function executeCd(commandSplit, stdin){
    if (commandSplit.length == 1){
        window.location = '/';
        return ["", path, true];
    }
    var commandOutput;
    var path = utils.filePath;
    var absolutePath = utils.getAbsolutePath(commandSplit[1]);
    if (!utils.isValid(absolutePath) || utils.isFile(absolutePath)){
        commandOutput = "Directory /" + absolutePath + " does not exist";
    } else {
        var fileDisplay = defaultFileDisplay;
        defaultFileDisplay = "";
        if (absolutePath == ""){
            window.location = "/";
            return [commandOutput, path, true];
        } else {
            if (fileDisplay == ""){
                window.location = '/' + absolutePath;
            } else {
                window.location = '/' + absolutePath + "/" + fileDisplay;
            }
            return [commandOutput, path, true];
        }
    }
    return [commandOutput, path, false];
}
commands["cd"] = executeCd;
command_desc["cd"] = "Change Directory";

function getNextHTML(commandOutput, num, path){
    commandOutput = commandOutput.replaceAll("\"", "&quot;");
    var html = "<div class=\"typewriter\">\n<span id=\"ghost_output_" + numLines + "\" class=\"ghost\">" + commandOutput + "</span>\n<span id=\"output_" + numLines + "\" class=\"terminal_content\" data-text=\"" + commandOutput +"\"></span>\n</div>\n";
    html += "<span id=\"header_" + (num + 1) + "\" class=\"terminal_header\">root@ehrencollins.org<span style=\"color: #ffffff;\">:</span><span style=\"color:#0077ff;\">/" + path + "</span><span style=\"color:#ffffff;\">$</span></span>\n"
    html += "<input type=\"text\" id=\"terminal_input_" + terminalNum + "\" name=\"textbox\" autocomplete=\"off\" size=100>";
    return html;
}

async function executeCommandList(commandSplit, stdin){
    var command_list = [];
    for (const [key, value] of Object.entries(commands)){
        command_list.push(key);
    }
    command_list.sort();
    var commandOutput = "";
    for (const command of command_list){
        commandOutput += "{c#ffff00}" + command + "{c#ffff00} - " + command_desc[command] + "\n";
    }
    return [commandOutput, utils.filePath, false];
}
commands["commands"] = executeCommandList;
command_desc["command"] = "Lists all commands";

commands["visitors"] = (commandSplit) => { return ["{c#ffff00}" + visits + "{c#ffff00} people have visited this website!", utils.filePath, false]; };
commands["clear"] = (commandSplit) => { return executeCd(["cd", "/" + utils.filePath]); };
commands["vim"] = (commandSplit) => { window.location = "/.misc/no.txt?display_type=nano"; return ["", utils.filePath, true]; };
commands["vi"] = commands["vim"];
commands["shutdown"] = (commandSplit) => { window.location = "/crash"; return ["", utils.filePath, true]; };

function getSubCommands(commandSplit){
    var subCommands = [];
    var operators = []
    var current = [];
    for (const el of commandSplit){
        if (el == "|" || el == ">" || el == ">>"){
            subCommands.push(current);
            operators.push(el);
            current = [];
        } else {
            current.push(el);
        }
    }
    subCommands.push(current);
    return [subCommands, operators];
}

function getCommandSplit(command){
    var commandSplit = [];
    var push = true;
    var current = "";
    for (const c of command){
        if (c == "\""){
            push = !push;
        } else if (push && c == " "){
            if (current.length > 0){
                commandSplit.push(current);
                current = "";
            }
        } else {
            current += c;
        }
    }
    if (current.length > 0){
        commandSplit.push(current);
    }
    return commandSplit;
}

export async function getCommandOutput(command, stdin){
    if (command.length <= 0){
        return ["", utils.filePath, false];
    }
    commandHistory.push(command);
    commandHistoryIndex = commandHistory.length;
    var commandSplit = getCommandSplit(command);
    terminal_input.readOnly = true;
    terminal_input.disabled = true;
    terminalNum++;
    var commandOutput;
    var path = utils.filePath;
    var end = false;
    const [subCommands, operators] = getSubCommands(commandSplit);
    for (let i = 0; i < subCommands.length; i++){
        const subCommand = subCommands[i];
        if (i > 0 && (operators[i - 1] == ">" || operators[i - 1] == ">>")){
            const operator = operators[i - 1];
            const file_name = subCommand[0];
            const absolutePath = utils.getAbsolutePath(file_name);
            var parentDirectory = utils.get(absolutePath.split("/").slice(0, -1).join("/"));
            var content;
            if (parentDirectory == null){
                return ["Directory /" + parentDirectory + " does not exist", utils.filePath, false];
            } else if (utils.get(absolutePath) == null){
                const file = {"name": file_name, "is_dir": false, "read": true, "write": true, "execute": false, "pretty_render": false, "type": "text"};
                parentDirectory["content"][file_name] = file;
                content = "";
                utils.cacheManifest();
            } else if (operator == '>>' && utils.get(absolutePath)['']) {
            } else {
                content = await utils.getFileContent(absolutePath);
            }
            if (operator == '>'){
                content = stdin;
            } else {
                content += stdin;
            }
            await utils.cacheFileContent(absolutePath, content);
            return ["", utils.filePath, false];
        }
        if (subCommand[0] == "sudo"){
            subCommand = subCommand.slice(1);
        }
        if (subCommand.length == 0) {
            commandOutput = "";
        }
        if (!Object.hasOwn(commands, subCommand[0])){
            var execPath = utils.getAbsolutePath(subCommand[0]);
            if (!subCommand[0].includes("/")){
                execPath = "/bin/" + subCommand[0];
            }
            const executable = utils.get(execPath);
            if (executable == null || !executable['execute']){
                commandOutput = subCommand[0] + ": command not found";
            } else {
                [commandOutput, path, end] = await exec.executeExecutable(executable, execPath, subCommand, stdin);
            }
        } else {
            [commandOutput, path, end] = await commands[subCommand[0]](subCommand, stdin);
        }
        stdin = commandOutput;
    }
    return [commandOutput, path, end];
}

export async function executeCommand(command, stdin){
    var commandOutput;
    var path = utils.filePath;
    var end = false;
    [commandOutput, path, end] = await getCommandOutput(command, stdin);
    if (end){
        return;
    }
    terminalNum++;
    terminal_form.insertAdjacentHTML("beforeend", getNextHTML(commandOutput, numLines, path));
    terminal_input = document.getElementById("terminal_input_" + terminalNum);
    terminal_input.addEventListener("keydown", function(event) {
        if (event.key == "Tab"){
            event.preventDefault();
            var lastAbsolute = utils.getAbsolutePath(terminal_input.value.split(" ").pop());
            var partial = lastAbsolute.split("/").pop();
            lastAbsolute = lastAbsolute.split("/").slice(0, -1).join("/");
            if (!utils.isValid(lastAbsolute)){
                return;
            }
            var objectList = utils.listObjects(lastAbsolute);
            var intersection = null;
            for (let i = objectList.length - 1; i >= 0; i--){
                if (!objectList[i].startsWith(partial)){
                    objectList.splice(i, 1);
                    continue;
                }
                if (intersection == null){
                    intersection = objectList[i];
                } else {
                    var index = 0;
                    while (index < intersection.length && index < objectList[i].length && intersection[index] == objectList[i][index]){
                        index++;
                    }
                    intersection = intersection.substring(0, index);
                }
            }
            if (intersection != null){
                terminal_input.value += intersection.substring(partial.length);
            }
        } else if (event.key == "ArrowUp"){
            event.preventDefault();
            if (commandHistoryIndex > 0){
                commandHistoryIndex--;
                terminal_input.value = commandHistory[commandHistoryIndex];
            }
        } else if (event.key == "ArrowDown"){
            event.preventDefault();
            if (commandHistoryIndex < commandHistory.length){
                commandHistoryIndex++;
                terminal_input.value = commandHistoryIndex == commandHistory.length? "":commandHistory[commandHistoryIndex];
            }
        }
    });
    numLines++;
    return true;
}
