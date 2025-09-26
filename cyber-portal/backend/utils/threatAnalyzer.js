const natural = require('natural');

class ThreatAnalyzer {
    constructor() {
        // Initialize stemmer
        this.stemmer = natural.PorterStemmer;
        
        // Define threat keywords with weights
        this.threatKeywords = {
            high: {
                'malware': 0.9,
                'virus': 0.9,
                'trojan': 0.9,
                'ransomware': 0.95,
                'breach': 0.8,
                'compromise': 0.8,
                'exploit': 0.8,
                'attack': 0.7,
                'hack': 0.8,
                'unauthorized': 0.7,
                'suspicious': 0.6,
                'critical': 0.9,
                'urgent': 0.7,
                'severe': 0.8,
                'ddos': 0.8,
                'phishing': 0.8,
                'injection': 0.8,
                'backdoor': 0.9,
                'rootkit': 0.9,
                'botnet': 0.8
            },
            medium: {
                'warning': 0.5,
                'alert': 0.5,
                'unusual': 0.4,
                'anomaly': 0.5,
                'failed': 0.4,
                'error': 0.3,
                'timeout': 0.3,
                'slow': 0.3,
                'issue': 0.3,
                'problem': 0.4,
                'concern': 0.4,
                'vulnerability': 0.6,
                'patch': 0.3,
                'update': 0.2
            },
            low: {
                'normal': 0.1,
                'routine': 0.1,
                'maintenance': 0.1,
                'scheduled': 0.1,
                'info': 0.1,
                'notification': 0.1
            }
        };

        // Severity indicators
        this.severityWords = {
            'critical': 0.9,
            'high': 0.8,
            'urgent': 0.7,
            'immediate': 0.8,
            'emergency': 0.9,
            'severe': 0.8,
            'major': 0.6,
            'minor': 0.3,
            'low': 0.2,
            'informational': 0.1
        };
    }

    analyzeText(text) {
        if (!text || typeof text !== 'string') {
            return {
                riskLevel: 'Low',
                confidence: 0.1,
                keywords: [],
                recommendation: 'Insufficient data for analysis'
            };
        }

        // Normalize text
        const normalizedText = text.toLowerCase();
        
        // Tokenize
        const tokens = natural.WordTokenizer.tokenize(normalizedText);
        
        // Calculate threat score
        let threatScore = 0;
        let matchedKeywords = [];
        let maxWeight = 0;

        // Check for threat keywords
        Object.keys(this.threatKeywords).forEach(category => {
            Object.keys(this.threatKeywords[category]).forEach(keyword => {
                if (normalizedText.includes(keyword)) {
                    const weight = this.threatKeywords[category][keyword];
                    threatScore += weight;
                    matchedKeywords.push(keyword);
                    maxWeight = Math.max(maxWeight, weight);
                }
            });
        });

        // Check for severity words
        Object.keys(this.severityWords).forEach(word => {
            if (normalizedText.includes(word)) {
                const weight = this.severityWords[word];
                threatScore += weight * 0.5; // Reduced weight for severity words
                if (!matchedKeywords.includes(word)) {
                    matchedKeywords.push(word);
                }
            }
        });

        // Calculate confidence based on text length and keyword density
        const textLength = tokens.length;
        const keywordDensity = matchedKeywords.length / Math.max(textLength, 1);
        let confidence = Math.min(keywordDensity * 2 + (maxWeight * 0.5), 1);

        // Adjust threat score based on text characteristics
        if (textLength < 10) {
            confidence *= 0.7; // Lower confidence for very short text
        }

        // Determine risk level
        let riskLevel;
        if (threatScore >= 1.5) {
            riskLevel = 'High';
        } else if (threatScore >= 0.7) {
            riskLevel = 'Medium';
        } else {
            riskLevel = 'Low';
        }

        // Generate recommendation
        const recommendation = this.generateRecommendation(riskLevel, matchedKeywords);

        return {
            riskLevel,
            confidence: Math.round(confidence * 100) / 100,
            keywords: matchedKeywords.slice(0, 10), // Limit to top 10 keywords
            recommendation,
            threatScore: Math.round(threatScore * 100) / 100
        };
    }

    generateRecommendation(riskLevel, keywords) {
        const baseRecommendations = {
            'High': [
                'Immediate investigation required',
                'Isolate affected systems if possible',
                'Escalate to security team',
                'Document all evidence',
                'Consider incident response protocol'
            ],
            'Medium': [
                'Monitor situation closely',
                'Gather additional information',
                'Review security logs',
                'Consider preventive measures',
                'Keep stakeholders informed'
            ],
            'Low': [
                'Document for future reference',
                'Continue normal monitoring',
                'Review during next security assessment',
                'Archive incident details'
            ]
        };

        const recommendations = baseRecommendations[riskLevel] || baseRecommendations['Low'];
        
        // Add specific recommendations based on keywords
        if (keywords.includes('malware') || keywords.includes('virus')) {
            recommendations.push('Run full antivirus scan');
        }
        if (keywords.includes('phishing')) {
            recommendations.push('Verify sender authenticity');
        }
        if (keywords.includes('breach') || keywords.includes('unauthorized')) {
            recommendations.push('Check access logs immediately');
        }
        if (keywords.includes('ddos')) {
            recommendations.push('Activate DDoS mitigation measures');
        }

        return recommendations.slice(0, 3).join('. ') + '.';
    }

    // Analyze incident description and title together
    analyzeIncident(title, description) {
        const combinedText = `${title} ${description}`;
        return this.analyzeText(combinedText);
    }
}

module.exports = new ThreatAnalyzer();