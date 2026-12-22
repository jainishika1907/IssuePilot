IssuePilot 🚀

An open-source issue discovery platform that helps developers find meaningful GitHub contribution opportunities based on their skills, experience, and interests.

Overview

Finding the right open-source issue to contribute to can be challenging, especially for developers who are new to open source. Developers often spend hours searching through repositories, evaluating project activity, and trying to identify issues that match their technical skills.

IssuePilot aims to simplify this process by bringing relevant GitHub issues into one place. It helps developers discover contribution opportunities, explore repository activity, and identify issues that align with their skills and experience.

The goal is to make open-source contribution discovery easier, more organised, and more accessible to developers at different experience levels.

Features

- GitHub Issue Discovery: Search and explore open issues across GitHub repositories.
- Skill-Based Recommendations: Find issues relevant to your programming languages and technical skills.
- Beginner-Friendly Filters: Discover issues labelled "good first issue", "beginner", or "help wanted".
- Advanced Search and Filtering: Filter issues by programming language, repository, labels, keywords, and issue status.
- Repository Activity Analysis: Explore repository information such as stars, forks, recent updates, and activity.
- Issue Details: View issue descriptions, labels, repository information, and direct GitHub links.
- Save Issues: Bookmark interesting issues to revisit later.
- Difficulty Estimation: Get an estimated difficulty level to help evaluate potential contributions.

Note: Features will be implemented progressively as the project develops. Difficulty and recommendation scores are estimates, not guarantees.

Tech Stack

Backend

- Python
- FastAPI
- HTTPX
- SQLAlchemy
- Pydantic

Database

- MySQL

Frontend

- HTML
- CSS
- JavaScript

External API

- GitHub REST API

Testing and Development

- Pytest
- Git
- GitHub

Installation

1. Clone the repository

git clone https://github.com/jainishika1907/issuepilot.git
cd issuepilot

2. Create a virtual environment

python -m venv venv

3. Activate the virtual environment

For Windows PowerShell:

.\venv\Scripts\Activate.ps1

For macOS/Linux:

source venv/bin/activate

4. Install dependencies

pip install -r requirements.txt

5. Configure environment variables

Create a ".env" file in the project root and add the required configuration.

GITHUB_TOKEN=your_github_token
DATABASE_URL=your_database_connection_string

Keep your actual ".env" file private. Never commit API tokens or credentials to GitHub.

6. Run the application

uvicorn backend.app.main:app --reload

The API will be available at:

http://127.0.0.1:8000

Interactive API documentation:

http://127.0.0.1:8000/docs

Usage

Once the application is running, developers will be able to:

1. Search for open-source GitHub issues.
2. Filter issues by programming language, labels, and keywords.
3. Explore repository activity before choosing an issue.
4. Find contribution opportunities matching their skills.
5. View issue details and open the original GitHub issue.
6. Save interesting issues for future reference.

Project Structure

issuepilot/
│
├── backend/
│   └── app/
│       ├── main.py
│       ├── config.py
│       │
│       ├── routes/
│       │   ├── issues.py
│       │   ├── repositories.py
│       │   ├── users.py
│       │   └── recommendations.py
│       │
│       ├── services/
│       │   ├── github_service.py
│       │   ├── recommendation_service.py
│       │   └── activity_service.py
│       │
│       ├── models/
│       ├── schemas/
│       └── database/
│
├── frontend/
│   ├── index.html
│   ├── css/
│   ├── js/
│   └── assets/
│
├── docs/
│   ├── architecture.md
│   └── api_documentation.md
│
├── tests/
├── requirements.txt
├── .env.example
├── .gitignore
└── README.md

Future Improvements

- AI-powered issue summarisation and explanations.
- Personalised contribution recommendations.
- Similar and duplicate issue detection.
- GitHub contribution tracking.
- Notifications for newly available matching issues.
- Assistance with understanding repository contribution guidelines.
- Improved difficulty estimation using issue and repository context.

License

This project is licensed under the MIT License.

---

IssuePilot — Discover the right issue. Make your first contribution. Build something meaningful.
