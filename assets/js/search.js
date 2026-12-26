import { materials, topics, authors, packs, authorById, topicById } from './data.js';
import { normalize } from './utils.js';

export function searchLibrary(query) {
  const tokens = normalize(query).split(/\s+/).filter(Boolean);
  if (!tokens.length) return { materials: [], topics: [], authors: [], packs: [], total: 0 };

  const test = (text, weight = 1) => {
    const value = normalize(text);
    if (!value) return 0;
    let score = 0;
    for (const token of tokens) {
      if (value.includes(token)) score += weight * (value.startsWith(token) ? 1.8 : 1);
    }
    return score;
  };

  const rankedMaterials = materials
    .map((material) => {
      const author = authorById(material.authorId);
      const topic = topicById(material.topic);
      const body = material.blocks
        .map((b) => b.text || b.title || b.label || (b.items ? b.items.map((i) => i.text || i).join(' ') : ''))
        .join(' ');
      const score =
        test(material.title, 10) +
        test(material.subtopic, 5) +
        test(material.tags.join(' '), 5) +
        test(material.summary, 4) +
        test(material.subtitle, 3) +
        test(author ? `${author.name} ${author.handle}` : '', 3) +
        test(topic ? topic.name : '', 3) +
        test(body, 1.4);
      return { item: material, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  const rankedTopics = materials.length ? topics
    .map((topic) => {
      const score = test(topic.name, 8) + test(topic.description, 3) + test(topic.subtopics.join(' '), 5);
      return { item: topic, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score) : [];

  const rankedAuthors = authors
    .map((author) => {
      const score =
        test(author.name, 8) +
        test(author.handle, 8) +
        test(author.role, 4) +
        test(author.expertise.join(' '), 4) +
        test(author.bio, 2);
      return { item: author, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  const rankedPacks = packs
    .map((pack) => {
      const score = test(pack.title, 8) + test(pack.subtitle, 4) + test(pack.description, 3) + test(pack.tags.join(' '), 4);
      return { item: pack, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  return {
    materials: rankedMaterials.map((x) => x.item),
    topics: rankedTopics.map((x) => x.item),
    authors: rankedAuthors.map((x) => x.item),
    packs: rankedPacks.map((x) => x.item),
    total: rankedMaterials.length + rankedTopics.length + rankedAuthors.length + rankedPacks.length
  };
}
