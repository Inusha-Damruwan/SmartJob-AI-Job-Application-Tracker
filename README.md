# 💼 SmartJob – AI Job Application Tracker

SmartJob is a full-stack AI-powered web application designed to simplify and organize the job application process. It helps users track job applications, analyze resumes using AI, and generate personalized cover letters.

---

## 🚀 Project Overview

This system allows users to:

* 📌 Track job applications in one place
* 📊 Monitor application progress with a dashboard
* 🤖 Analyze resumes using AI
* ✍️ Generate AI-based cover letters
* 📅 Organize job search activities efficiently

---

## 🛠️ Technology Stack

### Frontend

* Angular

### Backend

* Spring Boot (Java)

### Database

* MySQL / PostgreSQL

### AI Integration

* OpenAI API
* Gemini / Groq (Fallback models)

---

## 📂 Project Structure

```bash
smartjob-app/
├── src/                  # Angular Frontend
├── smartjob-backend/     # Spring Boot Backend
│   ├── src/main/java
│   ├── resources
│   └── pom.xml
```

---

## 📊 Features

### 📌 Dashboard

* View total jobs, interviews, rejections, and offers
* Track overall job application progress

### ➕ Add Job

* Add job details (company, role, status, deadline, notes)

### 📋 Job Tracking

* View all job applications
* Filter by status
* Edit and delete jobs

### 🤖 Resume Analyzer (AI)

* Resume score
* ATS compatibility score
* Missing skills
* Improvement suggestions

### ✍️ AI Cover Letter Generator

* Generate personalized cover letters
* Multiple tone options (professional, formal, friendly)
* Download or save

---

## 🧠 AI Workflow

User Input → OpenAI API → (Fallback: Gemini / Groq) → Response

---

## 📡 API Endpoints (Backend)

### Job APIs

* POST /api/jobs
* GET /api/jobs
* PUT /api/jobs/{id}
* DELETE /api/jobs/{id}

### Resume APIs

* POST /api/resume/analyze

### Cover Letter APIs

* POST /api/cover-letter/generate

---

## ⚙️ Setup Instructions

### 1. Clone the Repository

```bash
git clone https://github.com/Inusha-Damruwan/SmartJob-AI-Job-Application-Tracker.git
```

### 2. Frontend Setup

```bash
cd src
npm install
ng serve
```

### 3. Backend Setup

```bash
cd smartjob-backend
mvn spring-boot:run
```

---

## 🔮 Future Improvements

* AI Interview Question Generator
* Job Recommendation System
* Resume Improvement Suggestions
* Deadline Reminder System

---

## 👨‍💻 Author

**Inusha Damruwan**
ICT Undergraduate | Full Stack Developer

---

## ⭐ Support

If you like this project, give it a ⭐ on GitHub!

---
