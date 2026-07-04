import {pollingBatch, problemId, submitBatch} from '../libs/judge0.lib.js'


export const createProblem = async (req, res) => {
  const {
    title,
    description,
    difficulty,
    testCases,
    tags,
    examples,
    constraints,
    codeSnippets,
    referenceSolutions,
  } = req.body;

  // if(req.user.role != "ADMIN")
  //   return res.status(403).json({message:"Access denied! Only admins can create problems."});

  try {
    for (const [language, code] of Object.entries(referenceSolutions)) {
      const languageId = problemId(language);

      if (!languageId) {
        return res.status(400).json({
          message: `Unsupported programming language: ${language}`,
        });
      }

      const submission = testCases.map(({ input, output }) => ({
        language_id: languageId,
        source_code: code,
        stdin: input,
        expected_output: output,
      }));

      console.log("\n==============================");
      console.log(`Submitting ${language} to Judge0...`);
      console.log("==============================");
      console.log("Submission Payload:");
      console.log(JSON.stringify(submission, null, 2));

      const submissionResult = await submitBatch(submission);

      console.log("\nSubmission Result:");
      console.log(JSON.stringify(submissionResult, null, 2));

      const tokens = submissionResult.map((result) => result.token);

      console.log("\nTokens:");
      console.log(tokens);

      const result = await pollingBatch(tokens);

      console.log("\nPolling Result:");
      console.log(JSON.stringify(result, null, 2));

      for (let i = 0; i < result.length; i++) {
        console.log(`\nChecking Testcase ${i + 1}`);
        console.log(JSON.stringify(result[i], null, 2));

        if (result[i].status.id !== 3) {
          console.log("\n❌ Failed Testcase");
          console.log("Status:", result[i].status);
          console.log("Stdout:", result[i].stdout);
          console.log("Stderr:", result[i].stderr);
          console.log("Compile Output:", result[i].compile_output);
          console.log("Message:", result[i].message);

          return res.status(400).json({
            message: `Reference solution failed for language: ${language} of testcase ${i + 1}`,
            status: result[i].status,
            stdout: result[i].stdout,
            stderr: result[i].stderr,
            compile_output: result[i].compile_output,
            message_from_judge0: result[i].message,
          });
        }
      }
    }

    const newProblem = await db.problem.create({
      data: {
        title,
        description,
        difficulty,
        testCases,
        tags,
        examples,
        constraints,
        codeSnippets,
        referenceSolutions,
        userId: req.user.id,
      },
    });

    return res.status(201).json(newProblem);
  } catch (error) {
    console.error("\n========== ERROR ==========");
    console.error(error);
    console.error("Message:", error.message);
    console.error("Stack:", error.stack);

    return res.status(500).json({
      message: "Error submitting problem",
      error: error.message,
    });
  }
};


export const getAllProblem=async(req,res)=>{}

export const updateProblem=async(req,res)=>{}

export const getProblemById=async(req,res)=>{}






