// Runs one Minishell command and returns { text, url?, clear?, exit? }.
function runCommand(line, projects) {
  const [cmd = "", ...args] = line.trim().split(/\s+/);
  const find = () => projects.find((p) => p.name.toLowerCase() === args.join(" ").toLowerCase());
  const missing = () => ({ text: `minishell: ${cmd}: ${args.length ? args.join(" ") + ": No such project" : "missing project name"}` });

  switch (cmd) {
    case "": return { text: "" };
    case "help": return { text: "ls             list projects\ncat <project>  read about one\nopen <project> open it on GitHub\nwhoami, echo, pwd, clear, exit" };
    case "ls": return { text: projects.map((p) => p.name).join("  ") };
    case "cat": {
      const p = find();
      return p ? { text: `${p.name} (${p.tech.join(", ")})\n${p.text}` } : missing();
    }
    case "open": {
      const p = find();
      return p ? { text: `Opening ${p.name}...`, url: `https://github.com/abdellahayad/${p.repo}` } : missing();
    }
    case "whoami": return { text: "Abdellah Ayad, software developer, 42 Network" };
    case "echo": return { text: args.join(" ") };
    case "pwd": return { text: "/home/abdellah/portfolio" };
    case "clear": return { text: "", clear: true };
    case "exit": return { text: "exit", exit: true };
    default: return { text: `minishell: ${cmd}: command not found` };
  }
}
if (typeof module !== "undefined") module.exports = runCommand;
