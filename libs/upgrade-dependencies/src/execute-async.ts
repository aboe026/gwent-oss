import { exec, ExecOptions } from 'node:child_process'

/**
 * Executes a command asynchronously in a new child process.
 *
 * @param config The configuration used to execute the command.
 * @param config.command The command to run.
 * @param config.options The options to pass when running the command.
 * @param config.streamOutput Whether or not the output of the command should be live-streamed to the current process stdout/stderr.
 * @param config.rejectStdErr Whether or not the promise should reject if the command receives any StdErr output.
 * @returns The response from the executed command.
 */
export default function executeAsync({
  command,
  options,
  streamOutput,
  rejectStdErr,
}: {
  command: string
  options?: ExecOptions
  streamOutput?: boolean
  rejectStdErr?: boolean
}): Promise<ExecResponse> {
  return new Promise((resolve, reject) => {
    const proc = exec(command, options, (error, stdout, stderr) => {
      if (error || (rejectStdErr && stderr)) {
        reject(error || stderr)
      } else {
        resolve({
          stdout: stdout.toString(),
          stderr: stderr.toString(),
        })
      }
    })
    if (streamOutput) {
      proc.stdout?.pipe(process.stdout)
      proc.stderr?.pipe(process.stderr)
    }
  })
}

interface ExecResponse {
  stdout: string
  stderr: string
}
