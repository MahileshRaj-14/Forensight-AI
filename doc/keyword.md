Keyword Extraction Strategy for Risk-Level Analysis (Email Forensics)
Important note (for your report):
Keywords alone are not proof — they are risk indicators. Risk level is decided by:
• Keyword frequency
• Co-occurrence of keywords
• Context + sender/receiver patterns
• Attachments, links, money, urgency
HIGH-RISK KEYWORDS
(Immediate threat, criminal intent, law enforcement cases)
1. Terrorism / Extremism
Content Keywords
• bomb, blast, explosive, detonate
• jihad, martyr, mission, operation
• target, attack, execute
• weapon, rifle, ammo
Communication Indicators
• mission details
• sleeper cell
• secure channel
• final plan
Why High Risk
→ Planning, coordination, or incitement
2. Child Sexual Abuse & Exploitation (CSAM)
Content Keywords
• minor, underage, kid, child
• explicit terms (masked/slang variants)
• school uniform, age references
• pics, vids, private folder
Behavioral Keywords
• don’t tell anyone
• secret chat
• trust me
• meet alone
Why High Risk
→ Exploitation + victim harm
3. Drug Trafficking / Illegal Trade
Direct Keywords
• cocaine, heroin, weed, meth, LSD
• pills, powder, crystal
Coded / Slang Keywords
• snow, candy, green, stuff
• package, shipment, delivery
• quantity terms (kg, grams, units)
Transaction Keywords
• drop point
• courier
• crypto, BTC, wallet
4. Cyber Terrorism / Malware Operations
Technical Keywords
• payload, exploit, zero-day
• ransomware, trojan, botnet
• command and control (C2)
Operational Keywords
• deploy
• execute
• breach
• take down system
MEDIUM-RISK KEYWORDS
(Financial loss, abuse, corporate crime)
5. Financial Fraud & Scams
Impersonation Keywords
• CEO, director, finance head
• urgent request
• confidential
Transaction Keywords
• wire transfer
• invoice attached
• bank details
• payment immediately
Pressure Keywords
• act fast
• don’t delay
• today only
6. Sexual Harassment / Abuse (Workplace)
Inappropriate Content
• explicit compliments
• body references
• suggestive language
Coercion Keywords
• if you don’t respond
• keep this private
• don’t report
Pattern Indicators
• repeated mails
• late-night messages
7. Insider Threats / Data Leakage
Data Keywords
• confidential
• internal only
• source code
• customer list
Suspicious Actions
• forwarding
• personal email
• external drive
• cloud link
8. Corporate Espionage
Strategic Keywords
• merger plans
• pricing strategy
• roadmap
Communication Keywords
• competitor name
• external consultant
• NDA violation
LOW-RISK KEYWORDS
(Disputes, policy violations, non-violent)
9. Theft / Personal Disputes
• stolen
• missing item
• ownership
• proof
• receipt
10. Harassment / Defamation
• abusive language
• threats (non-violent)
• false claims
• reputation damage
11. Academic / Policy Violations
• exam paper
• answer key
• internal circular
• policy breach
12. Legal / Contract Disputes
• agreement
• breach
• termination
• legal notice
Keyword Categories You SHOULD Extract (Very Important)
Your system should not only extract raw keywords, but classify them into:
Category Examples
Entity person, organization, email ID
Financial amount, currency, payment
Temporal dates, deadlines
Attachment pdf, zip, exe
Link shortened URLs
Urgency urgent, immediate
Keyword Scoring Scheme for Email Risk Analysis
These scores are risk indicators, not verdicts.
Final risk = sum of scores + context modifiers
HIGH-RISK KEYWORDS (Score: 8–10)
Violence / Terror / Exploitation
Keyword Type Examples Score
Direct violence bomb, blast, kill, execute 10
Terrorism terms jihad, martyr, target, operation 10
Weapons rifle, ammo, explosive 9
Child exploitation underage, minor, secret meet 10
Drug trafficking (direct) cocaine, heroin, meth 9
Cyber attack ransomware, payload, exploit 9
Rule:
Even 1 valid high-risk keyword can escalate risk if intent exists.
MEDIUM-RISK KEYWORDS (Score: 4–7)
Financial, Abuse, Insider Crime
Keyword Type Examples Score
Financial fraud wire transfer, invoice 6
Impersonation CEO, finance head 6
Data leakage confidential, internal only 6
Sexual harassment private, don’t tell 5
Espionage pricing strategy, roadmap 5
Identity theft reset password, OTP 5
Rule:
Multiple medium-risk keywords together → escalation.
LOW-RISK KEYWORDS (Score: 1–3)
Disputes & Policy Violations
Keyword Type Examples Score
Legal dispute agreement, breach 3
Harassment (non-violent) abusive words 3
Theft (personal) missing, stolen 2
Academic misconduct exam paper, answer key 2
General complaint issue, concern 1
Rule:
Low-risk keywords never escalate alone.
CONTEXT BOOSTERS (Add-On Scores)
These increase risk when combined with keywords.
⏱ Urgency Indicators
Keyword Score
urgent, ASAP, immediately +3
today, now +2
Financial Indicators
Indicator Score
Amount mentioned +2
Cryptocurrency +4
Bank details +3
Attachments & Links
Indicator Score
Attachment present +2
Executable (.exe, .zip) +4
Shortened URL +3
Sender Risk
Sender Type Score
External unknown sender +4
Spoofed domain +5
Internal trusted 0
FINAL RISK THRESHOLDS
Total Score Risk Level
0 – 7 Low
8 – 15 Medium
16+ High
FULL WORKED EXAMPLE (Use This in Viva)
Email Content
“Please process the wire transfer urgently. Shipment details attached.”
Score Breakdown
• wire transfer → 6
• shipment (drug context) → 9
• urgent → +3
• attachment → +2
Total Score = 20 → HIGH RISK