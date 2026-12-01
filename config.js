const CONFIG = {
  CHROME_VERSION: 88,
  CONVERSATION_API: 'https://chat.openai.com/backend-api/conversation',
  OPENAI_API: 'https://api.openai.com/v1',
  PROMPT_TEMPLATES: [
    { prompt: "{title}: {description}. Related keywords: {keywords}."},
    { prompt: "Exploring {title}: {description}. Key aspects: {keywords}."},
    { prompt: "Dive into {title} with a focus on {description}. Consider the following: {keywords}."},
    { prompt: "Discuss the topic of {title}, specifically {description}. Touch upon the following points: {keywords}."},
    { prompt: "Analyze {title} in relation to {description}. Incorporate these ideas: {keywords}."},
    { prompt: "Examine the concept of {title} through the lens of {description}. Include these themes: {keywords}."},
    { prompt: "Uncover insights about {title} by investigating {description}. Pay attention to these elements: {keywords}."},
    { prompt: "Delve into the subject of {title} by addressing {description}. Consider these factors: {keywords}."},
    { prompt: "Explore the nuances of {title} while contemplating {description}. Keep these concepts in mind: {keywords}." },
    { prompt: "Investigate the intricacies of {title} by focusing on {description}. Reference these ideas: {keywords}."},
    { prompt: "{title}: {description}. Related keywords: {keywords}."},
    { prompt: "Exploring {title}: {description}. Key aspects: {keywords}."},
    { prompt: "Compare and contrast {title} with other related concepts. Explain {description} and make connections with these keywords: {keywords}."},
    { prompt: "Create a compelling argument in favor of {title}, using {description} as your main point. Strengthen your argument by incorporating these keywords: {keywords}."},
    { prompt: "Dive into {title} with a focus on {description}. Consider the following: {keywords}."},
    { prompt: "Design a solution for a problem related to {title}, taking into account {description}. Be sure to address the following concerns: {keywords}."},
    { prompt: "Envision the future of {title} in the context of {description}. Anticipate potential challenges and opportunities by considering these keywords: {keywords}."},
    { prompt: "Critique the current state of {title} by examining {description}. Offer recommendations for improvement, keeping these factors in mind: {keywords}."},
    { prompt: "Propose a research study on {title}, focusing on {description}. Explain the methodology and expected outcomes, incorporating these themes: {keywords}."},
    { prompt: "Write an informative article about {title} for a general audience. Provide an overview of {description}, and highlight the significance of these key points: {keywords}."},
    { prompt: "Explore the nuances of {title} while contemplating {description}. Keep these concepts in mind: {keywords}." },
    { prompt: "Design a solution for a problem related to {title}, taking into account {description}. Be sure to address the following concerns: {keywords}."},
    { prompt: "{title}: {description}. Related keywords: {keywords}."},
    { prompt: "Exploring {title}: {description}. Key aspects: {keywords}."}
  ]
  // Other constant values as needed.
};
