---
title: Are the big labs about to eat robotics? – Sergey Levine
author: Sergey Levine and Dwarkesh Patel
url: "https://www.youtube.com/watch?v=ZEheHVY89Iw"
kind: interview
read: 2026-12-24
---
It seems like the title of the video did not have much to do with most of the content of the interview, this was interesting nonetheless.

A study that Levine quoted:
> Some researchers took juvenile cats...one of them gets to walk around and look at stuff. The other one is sitting in a little basket so that it sees everything that the first cat sees, but it doesn’t get to actually control the movement... What they found is that the cat that was passive develops much worse visual acuity than the one that was controlling the movements. To me, the lesson... is that it offers a hint as to why people can learn things seemingly very efficiently...why a 4 year old can develop more sophisticated motor control than the best robots we can build.

If you watched at around the 30-minute segment, they were discussing the disparity of capability in low-level motor skills in humans v robots. Not only is it difficult to specify these low-level actions to robots, another challenge is to ensure long-horizon robustness or recovery after failure, and also the ability for humans to perform menial tasks without as much a conscious thought (presumably, as opposed to LLMs / modern architectures require the chain of reasoning, though this might be changing via loop transformers). The name for these linguistically and symbolically underspecified tasks is called "tacit knowledge". 

While I believe tacit knowledge is very much a human-centered construct [^1], if we accept this terminology, Levine's hypothesis is that robots can bridge this gap in emulating human's tacit knowledge by interacting and playing around in the world. It's another thread coming back to the robotics data flywheel, and the Bitter Lesson. 

[^1]: [Some argue](https://cacm.acm.org/opinion/tacit-knowledge-and-ai/) that tacit knowledge is a barrier for AI's trying to emulate common sense, understanding and stable, general intelligence. My objection: "tacit knowledge" is yet another systematic limitation. Think of the human body and mind as a system: we won't know how our internals work just by merely existing, yet that doesn't mean our internals are inherently a more privileged truth of reality. We study human biology all the time, it's considered a science. It just means that we, as the system, are ill-equipped to observe inside the system; it does not imply that different systems, especially silicon, will have the same foundational difficult as us in understanding this ensemble of "tacit knowledge".