import { Experience, IconCard, PortfolioData, ThemePallete } from '../models/models';

export interface SkillCategoryData {
  title: string;
  icons: Array<IconCard>;
}

export interface AiModelItem extends PortfolioData {
  badge: string;
  tags: string[];
}

export const PORTFOLIO_PROFILE = {
  brand: 'AGT',
  name: 'ASWINTH GT',
  displayName: 'Aswinth GT',
  videoUrl: 'Aswinth_intro.mp4',
  resumePdfUrl: 'aswinth.pdf',
  cvUrl: 'https://portfolio-aswinthgts-projects.vercel.app',
  roles: [
    'AI & Machine Learning',
    'MEAN Stack Developer',
    'PYTHON Developer',
    'Web Technologies',
    'Full Stack Developer',
    'MERN Stack Developer',
  ],
};

export const ABOUT_DATA = {
  heading: 'The Architect Behind the Code',
  subHeading: 'Who I Am',
  bio: 'Driven by a passion for Software Development and AI, I love building intelligent, scalable, and impactful applications that deliver real value. From designing modern web applications to developing AI-powered solutions, I focus on writing clean, maintainable code and creating seamless user experiences. Constantly exploring the latest innovations in AI, cloud technologies, and software architecture to build the next generation of software.',
  highlights: ['Software Development', 'AI', 'AI-powered'],
  careerStartDate: '2022-10-03',
  projectsCount: '30+',
};

export const SKILL_CATEGORIES: Array<SkillCategoryData> = [
  {
    title: 'AI & Machine Learning',
    icons: [
      { iconUrl: 'https://huggingface.co/front/assets/huggingface_logo-noborder.svg', iconName: 'Hugging Face', percentage: 85 },
      { iconUrl: 'https://upload.wikimedia.org/wikipedia/commons/1/10/PyTorch_logo_icon.svg', iconName: 'PyTorch / Transformers', percentage: 80 },
    ],
  },
  {
    title: 'AI Agents & Frameworks',
    icons: [
      { iconUrl: 'images/hermes-agent.png', iconName: 'Hermes Agent', percentage: 85 },
      { iconUrl: 'https://avatars.githubusercontent.com/u/126733545?s=200&v=4', iconName: 'LangChain', percentage: 85 },
      { iconUrl: 'https://github.com/genkit-ai/genkit/raw/main/docs/resources/genkit-logo-dark.png', iconName: 'Firebase Genkit', percentage: 80 },
      { iconUrl: 'https://opencode.ai/_build/assets/preview-opencode-wordmark-simple-light-JrIbT-1j.png', iconName: 'OpenCode', percentage: 90 },
      { iconUrl: 'https://github.com/github/copilot-sdk/raw/main/assets/RepoHeader_01.png', iconName: 'GitHub Copilot', percentage: 95 },
    ],
  },
  {
    title: 'Frontend Mastery',
    icons: [
      { iconUrl: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/angular/angular-original.svg', iconName: 'Angular', percentage: 100 },
      { iconUrl: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/react/react-original.svg', iconName: 'React', percentage: 90 },
      { iconUrl: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/typescript/typescript-original.svg', iconName: 'TypeScript', percentage: 100 },
      { iconUrl: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/javascript/javascript-original.svg', iconName: 'Javascript', percentage: 100 },
      { iconUrl: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/html5/html5-original.svg', iconName: 'HTML 5', percentage: 100 },
      { iconUrl: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/css3/css3-original.svg', iconName: 'CSS 3', percentage: 90 },
      { iconUrl: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/angularmaterial/angularmaterial-original.svg', iconName: 'Material', percentage: 90 },
      { iconUrl: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/bootstrap/bootstrap-original.svg', iconName: 'BootStrap', percentage: 98 },
    ],
  },
  {
    title: 'Backend & APIs',
    icons: [
      { iconUrl: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/nodejs/nodejs-original.svg', iconName: 'Node.js', percentage: 98 },
      { iconUrl: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/express/express-original.svg', iconName: 'Express.js', percentage: 95 },
      { iconUrl: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/python/python-original.svg', iconName: 'Python', percentage: 80 },
      { iconUrl: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/fastapi/fastapi-original.svg', iconName: 'FastAPI', percentage: 80 },
      { iconUrl: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/djangorest/djangorest-line.svg', iconName: 'Django REST', percentage: 50 },
    ],
  },
  {
    title: 'Database & Cloud',
    icons: [
      { iconUrl: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/mongodb/mongodb-original.svg', iconName: 'Mongo DB', percentage: 90 },
      { iconUrl: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/docker/docker-original.svg', iconName: 'Docker', percentage: 90 },
      { iconUrl: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/kubernetes/kubernetes-original.svg', iconName: 'Kubernetes', percentage: 90 },
      { iconUrl: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/azuredevops/azuredevops-original.svg', iconName: 'Azure DevOps', percentage: 80 },
    ],
  },
  {
    title: 'Tools & Ecosystem',
    icons: [
      { iconUrl: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/git/git-original.svg', iconName: 'Git', percentage: 90 },
      { iconUrl: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/github/github-original.svg', iconName: 'GitHub', percentage: 90 },
      { iconUrl: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/npm/npm-original-wordmark.svg', iconName: 'Npm', percentage: 95 },
    ],
  },
];

export const AI_MODELS_DATA: Array<AiModelItem> = [
  {
    head: 'Phi-3.5 Mini Personal Assistant',
    body: "Fine-tuned model based on 'aswinth37/aswinth-phi3.5-mini-personal-assistant-v1'. Trained specifically using my personal resume data to act as a personalized AI assistant.",
    url: 'https://huggingface.co/aswinth37/aswinth-phi3.5-mini-personal-assistant-v1',
    backGroundImage: 'https://huggingface.co/front/assets/huggingface_logo-noborder.svg',
    badge: 'Personal Assistant',
    tags: ['Phi-3.5 Mini', 'Resume Dataset', 'Fine-Tuned'],
  },
  {
    head: 'Fintech AI Model',
    body: "A private fine-tuned model ('aswinth37/fintech-ai-model'). Created by crawling all pages of fintech.com to build a 98K dataset, ensuring the model possesses deep domain knowledge about the website.",
    url: 'https://huggingface.co/aswinth37/fintech-ai-model',
    backGroundImage: 'https://huggingface.co/front/assets/huggingface_logo-noborder.svg',
    isPrivate: true,
    badge: 'Private Model',
    tags: ['98K Custom Dataset', 'Web Crawled', 'Fintech Domain'],
  },
];

export const PORTFOLIO_DATA: Array<PortfolioData> = [
  {
    head: 'remote-coding-mcp',
    body: 'A zero-config MCP server that lets any AI (Gemini, Claude, GPT, etc.) read and write code directly on your machine — over the internet.',
    url: 'https://www.npmjs.com/package/remote-coding-mcp',
    backGroundImage: 'images/npm.jpg',
  },
  {
    head: 'Smoky AI Agent',
    body: 'AI-powered coding assistant for VS Code with Copilot SDK, local LLM, and MCP tool support.',
    url: 'https://marketplace.visualstudio.com/items?itemName=aswinth.smoky',
    backGroundImage: 'https://aswinth.gallerycdn.vsassets.io/extensions/aswinth/smoky/0.0.16/1781892668437/Microsoft.VisualStudio.Services.Icons.Default',
  },
  {
    head: 'Replace Env Variables Task',
    body: 'Replace Env in File is an Azure DevOps custom task that replaces placeholders in a file with values from pipeline variables or environment variables.',
    url: 'https://marketplace.visualstudio.com/items?itemName=aswinth.replace-env-extension',
    backGroundImage: 'images/replace_env.png',
  },
  {
    head: 'agt360image-view',
    body: 'An Angular component for displaying and interacting with 360-degree images.',
    url: 'https://www.npmjs.com/package/agt360image-view',
    backGroundImage: 'images/npm.jpg',
  },
  {
    head: 'agtcalendar',
    body: 'view the calendar view in your Project',
    url: 'https://www.npmjs.com/package/agtcalendar',
    backGroundImage: 'images/npm.jpg',
  },
  {
    head: 'Creating Angular Libraries',
    body: "Creating an Angular library is a valuable skill that allows you to encapsulate and share reusable components, services, and other code across multiple Angular applications. In this article, we'll walk through the steps to create an Angular library from scratch.",
    url: 'https://www.c-sharpcorner.com/article/a-comprehensive-guide-to-creating-angular-libraries',
    backGroundImage: 'images/angular.jpg',
  },
  {
    head: 'Server-Sent Events',
    body: "Server-Sent Events (SSE) is a powerful technology that enables servers to push real-time updates to web clients over HTTP. When combined with Angular on the client side and Node.js on the server side, SSE offers a seamless and efficient way to build dynamic, data-driven web applications. In this article, we'll explore how to implement SSE in an Angular application with a Node.js backend.",
    url: 'https://www.c-sharpcorner.com/article/leveraging-server-sent-events-sse-with-angular-and-node-js',
    backGroundImage: 'images/web.jpg',
  },
  {
    head: 'Angular SEO',
    body: 'Search Engine Optimization (SEO) is crucial for the success of any website. While Angular is a powerful framework for building dynamic single-page applications, it presents unique challenges for SEO due to its reliance on JavaScript for rendering content. In this guide, we’ll explore best practices for optimizing an Angular application for search engines, including how to implement meta tags for different pages dynamically.',
    url: 'https://dev.to/aswinthgt/mastering-seo-with-angular-v18-5166',
    backGroundImage: 'images/seo.png',
  },
];

export const EXPERIENCES_DATA: Array<Experience> = [
  {
    endYear: 'Present',
    startYear: '2023',
    position: 'AI Developer & Software Developer',
    place: 'Zero Pixels, Info Park, India',
    about: 'Led the optimization of Auth0 authentication workflows and scalable MongoDB integration within MEAN stack applications. Fine-tuned AI models using PEFT LoRA adapters, fostering heightened security, reduced login times, and seamless performance for a growing user base, utilizing Angular, React, Node.js, Express.js, Python, MongoDB, Git, and GitHub.',
  },
  {
    endYear: '2023',
    startYear: '2022',
    position: 'Angular Developer',
    place: 'Fakeeh Tech, Techno Park, India',
    about: 'Restructured the project in an Angular-compatible format to enhance readability. Optimized the project’s bundle size, resulting in improved performance. Created a separate library module for multiple project development. Ensured scalability and efficiency of the library module. Developed a dynamic form component for use across different forms with varying styles and functionalities. Angular, Angular Material, Bootstrap, CSS3, HTML5, TFS',
  },
];

export const TESTIMONIAL_DATA = {
  heading: 'Voices of Collaboration',
  appreciation: 'Within the realm of technology, Aswinth shines as a developer extraordinaire, consistently delivering innovative solutions. Their expertise and dedication set a high standard, inspiring peers in the community.',
  by: 'Suji Kumar',
  byPosition: 'Associate Architect, _G10X',
  avatar: 'images/profile.png',
};

export const CONTACT_DATA = {
  heading: "Let's Build the Future",
  subHeading: 'Have a project in mind?',
  email: 'aswinthgt@gmail.com',
  phone: '+91 9025294492',
  location: 'Kochi, Kerala, India',
  waMessage: 'Hi, Aswinth G T',
  emailSubject: 'Interested in Discussing Your Profile',
  emailBody:
    `Hi Aswinth,\n\n` +
    `I came across your profile and would like to discuss an opportunity with you. Here are the details:\n\n` +
    `- Job Role:\n` +
    `- Location:\n` +
    `- Company Name:\n` +
    `- Job Description:\n\n` +
    `Please let me know if you're interested, and we can schedule a call to discuss further.\n\n` +
    `Looking forward to your response.\n\n` +
    `Best regards,\n` +
    `Your Name`,
  links: {
    linkedIn: 'https://www.linkedin.com/in/aswinth37',
    wa: `https://wa.me/919025294492?text=${encodeURI('Hi, Aswinth G T')}`,
    tel: 'tel:+919025294492',
    location: 'https://maps.app.goo.gl/EDSheYqdGMNeRhRJ8',
    fb: 'https://www.facebook.com/aswinth.aswinth.7399',
    gitHub: 'https://github.com/Aswinthgt?tab=repositories',
  },
  footerText: 'thanks for scrolling',
};

export const THEME_GALLERY: Array<ThemePallete> = [
  { value: 'Mocha', dark: 'mocha', light: 'latte', previewColor: '#cba6f7', badge: 'Dark' },
  { value: 'Macchiato', dark: 'macchiato', light: 'latte', previewColor: '#c6a0f6', badge: 'Mid' },
  { value: 'Frappé', dark: 'frappe', light: 'latte', previewColor: '#ca9ee6', badge: 'Muted' },
  { value: 'Latte', dark: 'mocha', light: 'latte', previewColor: '#8839ef', badge: 'Light' },
  { value: 'Sapphire', dark: 'catppuccin-sapphire-dark', light: 'catppuccin-sapphire-light', previewColor: '#74c7ec', badge: 'Accent' },
  { value: 'Green', dark: 'catppuccin-green-dark', light: 'catppuccin-green-light', previewColor: '#a6e3a1', badge: 'Accent' },
  { value: 'Peach', dark: 'catppuccin-peach-dark', light: 'catppuccin-peach-light', previewColor: '#fab387', badge: 'Accent' },
  { value: 'Pink', dark: 'catppuccin-pink-dark', light: 'catppuccin-pink-light', previewColor: '#f5c2e7', badge: 'Accent' },
  { value: 'Lavender', dark: 'catppuccin-lavender-dark', light: 'catppuccin-lavender-light', previewColor: '#b4befe', badge: 'Accent' },
];
