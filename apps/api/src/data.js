export const users = [
  { id: "u-admin", email: "admin@edusphere.local", name: "Asha Admin", role: "admin", password: "Admin123!" },
  { id: "u-author", email: "author@edusphere.local", name: "Ivy Instructor", role: "instructor", password: "Author123!" },
  { id: "u-learn", email: "learner@edusphere.local", name: "Leo Learner", role: "learner", password: "Learner123!" }
];

export const courses = [
  {
    id: "course-node",
    title: "Modern Node.js",
    description: "Build dependable APIs with Node.js and PostgreSQL.",
    level: "Intermediate",
    ownerId: "u-author",
    published: true,
    topics: [
      {
        id: "topic-foundations",
        title: "Foundations",
        position: 1,
        lessons: [
          { id: "lesson-runtime", title: "The Node.js runtime", position: 1, type: "video", durationMinutes: 18, locked: false },
          { id: "lesson-modules", title: "Modules and async work", position: 2, type: "article", durationMinutes: 22, locked: true }
        ]
      },
      {
        id: "topic-apis",
        title: "Production APIs",
        position: 2,
        lessons: [
          { id: "lesson-validation", title: "Validation and failures", position: 1, type: "video", durationMinutes: 25, locked: true }
        ]
      }
    ],
    assessments: [
      {
        id: "assessment-node-quiz",
        title: "Node.js knowledge check",
        maxAttempts: 3,
        questions: [
          { id: "q1", prompt: "Which statement should not block a Node.js event loop?", options: ["await file read", "while(true)", "JSON.parse small payload", "setTimeout"], answer: "await file read" },
          { id: "q2", prompt: "Which HTTP status is appropriate for invalid input?", options: ["200", "400", "204", "301"], answer: "400" }
        ]
      }
    ]
  }
];

export const enrollments = new Map();
export const lessonProgress = new Map();
export const attempts = new Map();
export const submissions = new Map();
export const certificates = new Map();
export const auditEvents = [];
export const assignments = new Map([
  ["assignment-node-api", {
    id: "assignment-node-api",
    courseId: "course-node",
    title: "Build a safe REST API",
    instructions: "Create an Express route with server-side validation and document the failure response.",
    dueAt: "2027-01-31T23:59:59.000Z",
    maxScore: 100
  }]
]);
export const assignmentSubmissions = new Map();
export const rubricScores = new Map();
export const notifications = new Map();
export const refreshTokens = new Map();
