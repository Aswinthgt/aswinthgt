import { Injectable, inject } from '@angular/core';
import { Meta } from '@angular/platform-browser';

import { MetaContent } from '../../../models/models';
import { MetaTagLinkedIn, MetaTagName, MetaTagProperty } from '../meta-enums'

@Injectable({
  providedIn: 'root'
})
export class SeoService {

  meta = inject(Meta)

  updateSEO(content?: Partial<MetaContent>) {

    const metaContent: MetaContent = {
      title: 'Aswinth GT | AI & Full-Stack Software Engineer',
      description: 'Full-Stack & AI Engineer building scalable web apps and AI systems with Angular, Next.js, React, Node.js, Python, FastAPI, LangChain, Genkit, Docker & Kubernetes.',
      image: 'https://personal.agtforge.in/images/profile-light.png',
      url: 'https://personal.agtforge.in/',
      keyWords: 'Aswinth GT, Aswinth, Portfolio, AI Developer, Full Stack Developer, Software Development Engineer, Angular, Next.js, React, Vue.js, TypeScript, Node.js, Express.js, Python, FastAPI, Django REST, .NET, MongoDB, PostgreSQL, pgvector, Machine Learning, Generative AI, AI Agents, MCP, Model Context Protocol, Hermes Agent, LangChain, Firebase Genkit, Hugging Face, PyTorch, Transformers, PEFT LoRA, Fine-Tuning LLMs, Docker, Kubernetes, Azure DevOps, CI/CD, SonarQube, Cypress, Auth0, OAuth, SEO',
      author: 'Aswinth GT',
      ...content
    }

    this.updateStandardTags(metaContent)
    this.updateGraphTags(metaContent)
    this.updateLinkedInTag(metaContent)
    this.updateTwitterTags(metaContent)
  }

  private updateStandardTags(metaContent: MetaContent) {
    this.meta.updateTag({ name: MetaTagName.DESCRIPTION, content: metaContent.description })
    this.meta.updateTag({ name: MetaTagName.TITLE, content: metaContent.title })
    this.meta.updateTag({ name: MetaTagName.IMAGE, content: metaContent.image })
    this.meta.updateTag({ name: MetaTagName.URL, content: metaContent.url })
    this.meta.updateTag({ name: MetaTagName.KEYWORDS, content: metaContent.keyWords })
    this.meta.updateTag({ name: MetaTagName.AUTHOR, content: metaContent.author })
    this.meta.updateTag({ name: MetaTagName.ROBOTS, content: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1' })
  }

  private updateGraphTags(metaContent: MetaContent) {
    this.meta.updateTag({ property: MetaTagProperty.DESCRIPTION, content: metaContent.description })
    this.meta.updateTag({ property: MetaTagProperty.TITLE, content: metaContent.title })
    this.meta.updateTag({ property: MetaTagProperty.IMAGE, content: metaContent.image })
    this.meta.updateTag({ property: MetaTagProperty.IMAGE_SECURE_URL, content: metaContent.image })
    this.meta.updateTag({ property: MetaTagProperty.IMAGE_TYPE, content: 'image/png' })
    this.meta.updateTag({ property: MetaTagProperty.IMAGE_WIDTH, content: '1294' })
    this.meta.updateTag({ property: MetaTagProperty.IMAGE_HEIGHT, content: '1056' })
    this.meta.updateTag({ property: MetaTagProperty.IMAGE_ALT, content: 'Aswinth GT - AI & Full-Stack Software Engineer Portfolio' })
    this.meta.updateTag({ property: MetaTagProperty.URL, content: metaContent.url })
    this.meta.updateTag({ property: MetaTagProperty.SITE_NAME, content: 'Aswinth GT Portfolio' })
    this.meta.updateTag({ property: MetaTagProperty.TYPE, content: 'website' })
    this.meta.updateTag({ property: MetaTagProperty.LOCALE, content: 'en_US' })
    this.meta.updateTag({ property: MetaTagProperty.KEYWORDS, content: metaContent.keyWords })
  }

  private updateLinkedInTag(metaContent: MetaContent) {
    this.meta.updateTag({ property: MetaTagLinkedIn.DESCRIPTION, content: metaContent.description })
    this.meta.updateTag({ property: MetaTagLinkedIn.TITLE, content: metaContent.title })
    this.meta.updateTag({ property: MetaTagLinkedIn.IMAGE, content: metaContent.image })
  }

  private updateTwitterTags(metaContent: MetaContent) {
    this.meta.updateTag({ name: MetaTagName.TWITTER_CARD, content: 'summary_large_image' })
    this.meta.updateTag({ name: MetaTagName.TWITTER_URL, content: metaContent.url })
    this.meta.updateTag({ name: MetaTagName.TWITTER_TITLE, content: metaContent.title })
    this.meta.updateTag({ name: MetaTagName.TWITTER_DESCRIPTION, content: metaContent.description })
    this.meta.updateTag({ name: MetaTagName.TWITTER_IMAGE, content: metaContent.image })
    this.meta.updateTag({ name: MetaTagName.TWITTER_IMAGE_ALT, content: 'Aswinth GT - AI & Full-Stack Software Engineer Portfolio' })
    this.meta.updateTag({ name: MetaTagName.TWITTER_CREATOR, content: '@aswinth37' })
  }
}
