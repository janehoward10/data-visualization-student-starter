# Hospital Quality Explorer

Hospital Quality Explorer is an interactive data visualization project built with public hospital quality data from the Centers for Medicare & Medicaid Services (CMS).

The goal of the project is to make hospital quality information easier to explore and compare without overwhelming users with the large number of measures available in the underlying dataset. The final design is organized around three main tasks:

**Explore hospitals → Compare hospitals → Inspect a hospital profile**

![Hospital Quality Explorer final dashboard](docs/images/final-explore.png)

## Live Project

**Hosted visualization:**  
https://janehoward10.github.io/data-visualization-student-starter/

**GitHub repository:**  
https://github.com/janehoward10/data-visualization-student-starter

---

## Motivation

CMS publishes a large amount of information about hospital quality, including overall ratings and performance measures related to mortality, safety, readmissions, patient experience, and other areas.

Although this information is useful, it can be difficult to quickly understand how hospitals compare or identify patterns across different locations and quality measures.

I wanted to create an interface that would make this data more approachable by allowing users to begin with a broad overview and progressively explore more detailed information.

Some of the questions the project is designed to support include:

- Where are highly rated hospitals located?
- How do hospitals in a selected state compare?
- How does one hospital compare with another?
- How does an individual hospital perform across several quality categories?
- Which quality measures are classified as better, similar to, or worse than comparison benchmarks?

Rather than showing every available variable at once, the project uses filtering, coordinated views, interaction, and progressive disclosure to help users explore the data in manageable steps.

---

## Data

The project uses the **CMS Hospital General Information** dataset.

The dataset contains information such as:

- Facility name
- City and state
- ZIP code
- Hospital type
- Hospital ownership
- Emergency services
- Overall CMS hospital rating
- Mortality measures
- Safety measures
- Readmission measures
- Patient experience measures
- Timely and effective care measures

The project primarily focuses on the overall CMS hospital rating along with mortality, safety, and readmission performance.

The geographic visualization currently uses hospital ZIP codes to estimate locations using ZIP-code centroids. Because of this, map points represent approximate locations rather than exact hospital building coordinates.

---

# Final Visualization

The final version of Hospital Quality Explorer is organized into three main views:

- **Explore**
- **Compare**
- **Hospital Profile**

Separating these tasks into individual views was an important part of the final design. Earlier versions placed many of the visualizations on one long page, which made the overall workflow harder to understand.

The tabbed structure allows users to focus on one task at a time while still moving naturally between exploration, comparison, and detailed inspection.

---

## Explore

The **Explore** view is the main entry point into the project.

Users can filter hospitals by:

- State
- Hospital type
- Hospital or city search

An interactive CMS rating legend allows users to emphasize specific star ratings while maintaining the surrounding context.

The geographic map displays hospitals using a consistent one-to-five-star color scale. Hovering over a hospital provides additional information such as hospital name, location, and CMS rating.

The ranked hospital view provides another way to examine the same hospitals numerically rather than geographically.

Together, these coordinated views allow users to move between geographic patterns and direct hospital rankings.

The Explore view also connects directly to the comparison workflow. Hospitals can be selected from the map or ranked view and carried into the Compare section.

---

# Design Process

The project developed through a series of weekly iterations. Each stage introduced new visualization or interaction techniques and helped shape the final structure.

---

## Early Exploration

The first major hospital visualization focused on a ranked view of hospitals based on their CMS overall rating.

Users could filter hospitals and inspect individual facilities through a relatively simple horizontal bar chart.

![Early ranked hospital visualization](docs/images/early-ranking.png)

This early version helped establish several important parts of the project:

- Filtering hospitals
- Encoding CMS ratings visually
- Selecting individual hospitals
- Displaying additional hospital information
- Creating a consistent color scale for quality ratings

At this stage, the visualization was useful for ranking hospitals, but it did not provide much geographic context or support direct comparisons between facilities.

---

## Adding Geographic Exploration

A later iteration introduced a geographic hospital map and an interactive CMS rating legend.

![Hospital map and interactive rating legend](docs/images/map-iteration.png)

Hospitals were plotted geographically and colored according to their overall CMS rating.

The rating legend also became interactive. Users could click rating categories to visually emphasize hospitals with matching ratings while fading other hospitals into the background.

This version also introduced several additional interactions:

- Map tooltips
- Linked highlighting between views
- Filtering by state and hospital type
- Search
- Pagination in the ranked hospital view

The map became one of the strongest parts of the project because it allowed hospital quality to be explored spatially rather than only as a ranked list.

One limitation of the map is that the original CMS dataset does not contain latitude and longitude values. ZIP-code centroids are therefore used to approximate hospital positions.

---

## Building Direct Hospital Comparison

As the project developed, I added the ability to directly compare two hospitals.

![Two-hospital comparison](docs/images/hospital-comparison.png)

The comparison view focuses on a small set of important metrics:

- CMS overall rating
- Mortality performance
- Safety performance
- Readmission performance

This made it easier to answer a question that was difficult in earlier versions: how does one specific hospital compare with another?

Rather than asking users to remember values from separate hospital selections, the two facilities can now be viewed side by side.

The comparison workflow also became more closely connected to the Explore view. Users can select hospitals while browsing the map or ranked hospital list and then move into the Compare tab.

---

## Developing the Hospital Profile

Another major part of the project came from an experiment using VizHub.

VizHub generated several possible visualization directions using the same CMS dataset, including:

- State-level hospital ratings
- Hospital type and ownership comparisons
- Quality-measure distributions
- Mortality, safety, and readmission views
- Individual hospital profiles

The **Hospital Profile** idea was the most useful because it complemented the geographic exploration and comparison tools that already existed.

![Detailed hospital quality profile](docs/images/hospital-profile.png)

I adapted the idea into a detailed profile showing how an individual hospital's reported measures are classified as:

- Better than the comparison benchmark
- No different from the comparison benchmark
- Worse than the comparison benchmark

The categories are normalized to percentages so the distributions can be compared more easily even when the number of reported measures differs between categories.

The profile focuses primarily on:

- Mortality
- Safety
- Readmission

Patient Experience and Timely & Effective Care are also present in the dataset, but this version of the CMS file does not provide the same Better / No Different / Worse classification counts for those groups, so those values are not presented as if they use the same benchmark structure.

---

# User Testing and Iteration

User testing played an important role in shaping the final version.

I showed the project to someone outside the class and asked them to explore it without much explanation.

Several issues became apparent.

First, some terms such as **Mortality Measures Better**, **Safety Measures Better**, and **Readmission Measures Better** were not immediately understandable to someone unfamiliar with the CMS dataset.

This led to adding clearer descriptions and explanatory information around these measures.

Another issue involved the comparison workflow. The user expected selecting a hospital on the map to connect directly to the comparison tool.

Earlier versions treated map selection and comparison as more separate interactions. The final version connects these tasks more directly.

The biggest usability issue was the overall page structure.

As more features were added, the project became a long scrolling dashboard containing:

- Filters
- Legend
- Map
- Ranking
- Hospital details
- Comparison
- Additional quality information

Although each individual visualization worked, the overall experience started to feel disconnected.

This feedback led to reorganizing the final project into three clear tabs:

**Explore | Compare | Hospital Profile**

This change reduced scrolling and made the purpose of each section much clearer.

---

# Interaction and Visual Design

Several interaction and visualization techniques explored throughout the course were incorporated into the project.

## Filtering

Users can narrow the dataset based on state, hospital type, and search terms.

Filtering allows the same visualization to support both broad exploration and more focused comparisons.

## Interactive Color Legend

CMS hospital ratings use a consistent one-to-five-star color scale.

The legend is interactive, allowing users to emphasize selected ratings while still maintaining the context of the full dataset.

## Tooltips

Hovering over hospitals on the map provides additional information without permanently adding more labels to the visualization.

This helps keep the map visually clean while still making detailed information available.

## Linked Views

Different parts of the interface use consistent hospital selections and visual encodings.

The goal is to make the map, ranked view, comparison view, and hospital profile feel like parts of the same system rather than unrelated charts.

## Progressive Disclosure

The project intentionally does not show every available detail immediately.

Users begin with an overview in Explore, then move to direct comparison or an individual hospital profile when they want more detail.

This helped address one of the main challenges of the CMS dataset: the large number of available variables.

---

# Design Decisions

One of the main design challenges throughout the project was deciding what information should be shown in the main interface.

CMS contains many different hospital quality measures, but displaying too many at once quickly makes the visualization difficult to interpret.

Instead of trying to include everything, the final project focuses on a smaller number of measures that support clear exploration and comparison.

Another important decision was maintaining consistent visual encoding throughout the project.

The same rating colors are reused across:

- The legend
- The map
- Ranked hospitals
- Selection states

This helps users maintain context when moving between views.

The project also moved away from one long dashboard and toward task-based navigation.

This was an important change because the final interface is not meant to simply display data. It is meant to support different user goals.

---

# Challenges and Limitations

## Approximate Geographic Locations

The CMS dataset used in this project does not include exact latitude and longitude coordinates.

Hospital locations are approximated using ZIP-code centroids.

This is sufficient for regional exploration, but the points should not be interpreted as exact hospital locations.

## CMS Terminology

Some CMS terminology is not immediately intuitive to users who are unfamiliar with healthcare quality reporting.

Terms such as Better, No Different, and Worse require context because they refer to performance relative to CMS comparison benchmarks.

Later versions of the project added more explanation around these measures.

## Missing Versus Zero Values

A value of zero does not necessarily mean that data is unavailable.

For example, zero Better measures can mean that the hospital reported measures but none were classified as better than the benchmark.

This is different from a hospital having no reported measures or the dataset not providing a particular classification.

Distinguishing between these situations became an important part of the Hospital Profile design.

## Balancing Detail and Simplicity

One of the largest challenges was deciding how much information to include.

The CMS dataset could support many additional visualizations, but continuing to add charts would make the interface increasingly difficult to use.

For the final version, I focused on refining the strongest interactions rather than adding more features.

---

# What I Learned

This project changed significantly from its earliest versions.

At the beginning, I was primarily thinking about how to visualize individual variables. As the project progressed, I started thinking more about how multiple visualizations and interactions could work together to support a larger user experience.

Some of the main concepts I explored include:

- D3 visualizations within React
- Interactive filtering
- Geographic visualization
- Tooltips
- Linked highlighting
- Interactive legends
- Brushing experiments
- Multiple coordinated views
- Comparison interfaces
- Progressive disclosure
- User testing
- Iterative design

One of the most important lessons from the project was that adding another visualization does not always make a project better.

Several of the biggest improvements came from simplifying the experience, clarifying interactions, and reorganizing existing functionality rather than adding more data.

User feedback was particularly helpful in identifying issues that were difficult to notice while developing the project, especially unclear terminology and the long scrolling layout.

The final Explore, Compare, and Hospital Profile structure is the result of that iterative process.

---

# Tools and Technologies

The project was built using:

- React
- TypeScript
- D3.js
- Vite
- GitHub
- GitHub Pages
- CMS Hospital General Information data
- TopoJSON / US geographic data
- ZIP-code coordinate data

AI-assisted development was also used throughout the project to prototype visualization ideas, troubleshoot implementation issues, explore alternative designs, and adapt reference examples into the React and D3 project structure.

---

# Final Result

The final Hospital Quality Explorer brings together the strongest ideas developed throughout the project into one interface.

The **Explore** view supports broad geographic and ranked exploration.

The **Compare** view allows two hospitals to be evaluated directly.

The **Hospital Profile** view provides a deeper look at the quality measures reported for an individual facility.

The project evolved from a simple hospital rating visualization into a more complete interactive dashboard through repeated prototyping, experimentation, user feedback, and refinement.

The final goal was not to visualize every field available in the CMS dataset, but to create a focused experience that makes hospital quality information easier to explore and understand.

---

## Project Links

**Live visualization:**  
https://janehoward10.github.io/data-visualization-student-starter/

**GitHub repository:**  
https://github.com/janehoward10/data-visualization-student-starter