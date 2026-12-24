export const categories = [
  "All",
  "Frameworks",
  "Artificial Intelligence",
  "Mobile Applications",
  "Web Development",
  "Automation",
  "Open Source",
  "Research",
];
export interface Project {
  id: string;
  name: string;
  subtitle: string;
  color: string;
  categories: number[];
  stack: string[];
  overview: string;
  problem: string;
  solution: string;
  work: string;
  features: string[];
  flow: [string, string][];
  challenge: string;
  result?: string;
  future: string;
  repo?: string;
  research?: boolean;
}
export const projects: Project[] = [
  {
    id: "skflow-dsml",
    name: "SKFlow DSML",
    subtitle: "Python framework · Automated machine learning",
    categories: [1, 2, 5, 6],
    color: "#61ded2",
    stack: ["Python", "scikit-learn", "pandas", "NumPy", "SciPy"],
    repo: "https://github.com/subramanian-sk22/skflow-dsml",
    overview:
      "A Python AutoML framework that trains and compares classification and regression pipelines on a CPU. It shows how each model was selected and saves the winning pipeline for reuse.",
    problem:
      "Comparing models by hand makes it easy to change the data split or preprocessing between runs and lose track of why a candidate won.",
    solution:
      "Run candidates on a shared split, record validation results and reserve a separate test set for the final evaluation.",
    work: "I built a Python library and command-line workflow for preparing mixed data, comparing models, explaining the results and exporting a reusable model bundle.",
    features: [
      "CSV and pandas DataFrame inputs",
      "Numeric, categorical and text preprocessing",
      "Group-aware and time-ordered validation",
      "Feature sensitivity and per-class recall",
      "Offline reports and batch prediction",
    ],
    flow: [
      ["Input", "Read a CSV or DataFrame and identify the prediction target."],
      [
        "Split",
        "Choose how rows are assigned to training, validation and testing.",
      ],
      ["Compare", "Fit candidate pipelines and compare validation metrics."],
      [
        "Export",
        "Save the selected model and preprocessing steps together for prediction.",
      ],
    ],
    challenge:
      "Model selection can overstate performance when the same data guides both tuning and evaluation. SKFlow reports validation and held-out results separately.",
    result:
      "In the local 2.0 benchmark, the standard SKFlow pipeline averaged 98.10% balanced accuracy on Wine across three 80/20 splits. The interactive comparison shows the recorded scores and run times.",
    future:
      "Extend the benchmark to more datasets and measure how search budgets affect model selection.",
  },
  {
    id: "sk-canvas-zk-studios",
    name: "SK Canvas ZK Studios",
    subtitle: "Flutter framework · Visual UI builder",
    categories: [1, 3, 6],
    color: "#a494ff",
    stack: ["Flutter", "Dart", "Node.js"],
    repo: "https://github.com/subramanian-sk22/SK_canvas_ZK_studios",
    overview:
      "A visual development framework for Flutter. Designers can position widgets freely on a canvas, reuse components and generate Dart source for a Flutter project.",
    problem:
      "Recreating a visual layout by hand in Dart can introduce small differences in spacing and widget placement.",
    solution:
      "Use a shared canvas definition for the visual editor, the preview and Flutter code generation.",
    work: "I developed a Flutter UI builder with a reusable SDK, sample layouts and source export, plus a local Node.js server for team workflows.",
    features: [
      "Free-position layout editor",
      "Screen-size presets",
      "Reusable components",
      "Flutter source export",
      "Local team server",
    ],
    flow: [
      ["Canvas", "Choose a screen size and arrange interface elements."],
      ["Components", "Configure widget content, position and appearance."],
      ["Preview", "Review the current layout before export."],
      [
        "Dart output",
        "Generate Flutter source to continue development in an app.",
      ],
    ],
    challenge:
      "The exported screen needs to reflect the designer’s placement choices. The builder carries the canvas coordinates through to the generated Flutter layout.",
    future:
      "Explore adaptive layout rules for screens with different aspect ratios.",
  },
  {
    id: "fuelwatch",
    name: "FuelWatch",
    subtitle: "AI Fuel Station Intelligence Platform",
    categories: [3],
    color: "#45dfa3",
    stack: ["Flutter", "Dart", "OpenStreetMap", "Overpass API", "REST APIs"],
    overview:
      "A cross-platform app for discovering fuel stations, checking availability and planning journeys with location-based services.",
    problem:
      "A nearby fuel pump on a map may be out of fuel. A driver needs both a route and current information before making a detour.",
    solution:
      "Combine a station map with availability reports from the people who visit each station.",
    work: "I built the Flutter interfaces and connected geolocation, OpenStreetMap and the Overpass API for nearby search, trip planning and shortage reporting.",
    features: [
      "Nearby station discovery",
      "Interactive maps",
      "Fuel availability",
      "Community shortage reports",
      "Trip planning",
      "Geolocation",
      "Responsive mobile screens",
    ],
    flow: [
      ["Location", "A driver’s position sets the search area."],
      [
        "Overpass API",
        "A geographic query retrieves nearby stations from OpenStreetMap.",
      ],
      [
        "Flutter map",
        "The app places stations on the map and displays their availability.",
      ],
      ["Trip planner", "Drivers choose a stop and share fuel updates."],
    ],
    challenge:
      "A station’s location and its fuel status come from different sources. I paired geographic search results with community updates in the same interface.",
    result: "10+ features, 15+ responsive screens and 3+ API integrations.",
    future:
      "Explore report freshness indicators to help drivers judge the reliability of each update.",
  },
  {
    id: "focusos",
    name: "FocusOS",
    subtitle: "AI-Powered Productivity Assistant",
    categories: [2, 3],
    color: "#ae90ff",
    stack: ["Flutter", "Python", "Firebase", "Artificial Intelligence"],
    overview:
      "An intelligent productivity assistant that turns screen time, focus sessions and habit data into personalized recommendations.",
    problem:
      "A screen-time total says little about when concentration breaks down.",
    solution:
      "Connect focus tracking and daily routines to personalized insights, reminders and wellness tools.",
    work: "I developed the Flutter modules and integrated Firebase and Python services for activity analytics and personalized suggestions.",
    features: [
      "Focus tracking",
      "Screen-time analytics",
      "Habit monitoring",
      "AI insights",
      "Smart reminders",
      "Wellness tools",
    ],
    flow: [
      ["Flutter", "Collects activity and focus sessions."],
      ["Firebase", "Stores user activity for analysis."],
      ["Python", "Analyzes patterns and generates recommendations."],
      ["Dashboard", "Presents insights, reminders and wellness tools."],
    ],
    challenge:
      "Different activities require different views. I separated tracking, analytics and reminders into modules backed by shared services.",
    result: "12+ application modules.",
    future: "Explore optional weekly summaries of focus patterns.",
  },
  {
    id: "milo",
    name: "MILO",
    subtitle: "Personal AI Voice Assistant",
    categories: [2, 3, 5],
    color: "#568bff",
    stack: ["Java", "Android SDK", "Gemini API", "SQLite", "Android Keystore"],
    overview:
      "An Android assistant combining voice commands, conversational AI and everyday productivity tools in a local workspace.",
    problem:
      "Switching apps to capture a thought, check a reminder or find a document interrupts the task at hand.",
    solution:
      "Give voice and text a common entry point with quick access from Android widgets and Quick Settings.",
    work: "I built voice and text interactions, reminders, notification assistance and encrypted local storage. General AI questions can use Gemini with approval.",
    features: [
      "English and Tamil voice input",
      "Conversational AI",
      "Smart reminders",
      "Notification assistance",
      "Local workspace",
      "Keystore protection",
      "Android widgets",
      "Quick Settings",
    ],
    flow: [
      [
        "Voice or text",
        "Android recognition or typed text supplies the request.",
      ],
      [
        "Command routing",
        "Distinguishes device actions from conversational requests.",
      ],
      [
        "Local tools or Gemini",
        "Phone tools run locally. Approved AI requests use Gemini.",
      ],
      ["Response", "The assistant displays a reply with optional speech."],
    ],
    challenge:
      "Personal commands can involve sensitive data. I kept workspace records encrypted and added confirmations for actions that need approval.",
    future:
      "Evaluate recognition quality across noisy environments and more devices.",
  },
  {
    id: "katlogic-ai",
    name: "KATLOGIC AI",
    subtitle: "AI-Powered Mobile Chat Application",
    categories: [2, 3],
    color: "#62e1fb",
    stack: ["Flutter", "Dart", "AI APIs", "REST APIs"],
    overview:
      "A cross-platform conversational application built during my AI application development internship at Slash Mark IT Solutions.",
    problem:
      "An AI service needs a mobile interface that makes it easy to ask a question and follow the response.",
    solution:
      "Pair a responsive Flutter conversation view with an AI text API.",
    work: "I developed the chat interface, handled message input and connected the conversation to the AI service.",
    features: [
      "Text conversation",
      "Responsive chat",
      "AI service integration",
      "Cross-platform mobile UI",
    ],
    flow: [
      ["Flutter chat", "Captures the text entered by the user."],
      ["Dart service", "Builds a request for the conversation."],
      ["AI API", "Generates a natural language reply."],
      ["Message list", "Renders the response in context."],
    ],
    challenge:
      "Network calls take time. I separated the request logic from the message view so the conversation could update when the response arrived.",
    future:
      "Explore offline drafts and clearer retry options for weak connections.",
  },
  {
    id: "video-automation",
    name: "Intelligent Video Editing Automation",
    subtitle: "AI-Assisted Video Editing and Research Platform",
    categories: [2, 4, 5, 7],
    color: "#ff9956",
    research: true,
    stack: [
      "Python",
      "FastAPI",
      "FFmpeg",
      "Whisper",
      "OpenCV",
      "NLP",
      "Machine Learning",
      "React",
    ],
    overview:
      "A research project exploring how speech and visual context can guide cuts in long-form videos.",
    problem:
      "Manually finding complete, relevant segments in long recordings takes repeated review.",
    solution:
      "Use transcription and semantic analysis to propose edits, then let the editor review the timeline before export.",
    work: "I'm exploring how keywords, speech boundaries and retention settings affect a cut. The interactive timeline demonstrates the proposed controls with sample segments.",
    features: [
      "Transcription",
      "Keyword trimming",
      "Semantic analysis",
      "Segment extraction",
      "Short-form generation",
      "Color grading",
      "Subtitles",
      "Custom duration",
      "Automated rendering",
    ],
    flow: [
      ["Source video", "Proposed ingestion via a React and FastAPI interface."],
      ["Whisper", "Transcribe speech and locate words in time."],
      [
        "Segment scoring",
        "Rank candidate clips using semantic and visual cues.",
      ],
      ["FFmpeg", "Render the reviewed cuts, audio and subtitles."],
    ],
    challenge:
      "Cutting to a duration target can break a sentence. The proposed approach prioritizes complete segments and keeps the editor in control.",
    future:
      "Compare generated cuts with human selections and evaluate sentence continuity.",
  },
  {
    id: "hushh",
    name: "Hushh Tech Website",
    subtitle: "Open-Source Software Engineering",
    categories: [4, 6],
    color: "#ccd6e6",
    stack: ["React", "TypeScript", "Vite", "GitHub", "Postman"],
    repo: "https://github.com/subramanian-sk22/hushh_Tech_website",
    overview:
      "Open-source frontend development, API testing and collaborative code review for the Hushh Tech website.",
    problem:
      "Feature changes need to work across interfaces and stay aligned with the backend.",
    solution:
      "Review incremental UI changes and validate the API responses they depend on.",
    work: "I implemented frontend improvements, fixed bugs, tested REST endpoints with Postman and participated in GitHub pull requests and code reviews.",
    features: [
      "Feature development",
      "Bug fixes",
      "Frontend performance",
      "Interface improvements",
      "API testing",
      "Code review",
    ],
    flow: [
      ["React UI", "Renders the public website."],
      ["TypeScript", "Defines the interface and data handling."],
      ["REST endpoints", "Supply data to frontend features."],
      ["Postman checks", "Validate responses during development."],
    ],
    challenge:
      "A UI issue can come from a component or a response. I tested endpoints independently and reviewed changes through pull requests.",
    result:
      "10+ feature enhancements and fixes. 20+ REST API endpoints tested.",
    future:
      "Extend automated regression coverage for frequently used API flows.",
  },
];
