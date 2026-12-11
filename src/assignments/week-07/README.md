# Hospital Quality Explorer

Hospital Quality Explorer is an interactive data visualization project for exploring and comparing U.S. hospital quality using public data from the Centers for Medicare & Medicaid Services (CMS).

The project was developed iteratively as part of a data visualization course. What began as a relatively simple hospital-rating comparison evolved into a multi-view dashboard designed around three primary tasks:

![Hospital Quality Explorer final dashboard](docs/images/final-explore.png) 

**Explore hospitals → Compare hospitals → Inspect a hospital profile**

## Project Motivation

CMS publishes a large amount of hospital quality information, but the number of measures and categories can make the data difficult to interpret quickly.

The goal of this project is to create a more approachable interface for answering questions such as:

- Where are highly rated hospitals located?
- How do hospitals in a selected region compare?
- How does one hospital compare with another?
- Is a hospital performing better, similarly, or worse than CMS comparison benchmarks across different quality categories?

Rather than displaying every available field simultaneously, the project uses filtering, interaction, and coordinated views to allow users to move from an overview into more detailed information.

## Data

The project uses the CMS Hospital General Information dataset.

The dataset contains information including:

- Facility name and location
- Hospital type
- Hospital ownership
- Emergency services
- Overall CMS hospital rating
- Mortality measures
- Safety measures
- Readmission measures
- Patient experience measures
- Timely and effective care measures

Hospital locations in the current map are approximated using ZIP-code centroids rather than exact facility coordinates.

## Current Design

The current version is organized into three main views.

### Explore

The Explore view is the main overview of the dataset.

Users can filter hospitals by state and hospital type, search for a hospital or city, and interact with the CMS star-rating legend.

The geographic map displays hospitals using the same rating colors used throughout the project. The ranked hospital view provides a numerical alternative to the geographic representation.

The goal is to allow users to explore the dataset from both spatial and comparative perspectives.

### Compare

The Compare view allows two hospitals to be selected and evaluated side by side.

The current comparison includes:

- Overall CMS rating
- Mortality performance
- Safety performance
- Readmission performance

Separating comparison into its own view was a result of user feedback. Earlier versions placed the hospital-selection controls and resulting comparison far apart on a long scrolling page, which made the workflow difficult to understand.

### Hospital Profile

The Hospital Profile view provides a deeper look at an individual facility.

This visualization was inspired by a prototype generated during an exploration using VizHub. The profile summarizes reported measures as:

- Better than the comparison benchmark
- No different from the comparison benchmark
- Worse than the comparison benchmark

The prototype was refined after user testing to include clearer descriptions of the measures and better handling of zero and unavailable values.

## Design Evolution

The project developed through a series of weekly prototypes.

Early versions focused on basic ranked hospital ratings and filtering. Later iterations added hover tooltips, pagination, a brushable scatterplot-matrix experiment, hospital-to-group comparisons, an interactive rating legend, and a geographic hospital map.

Linked highlighting was then introduced so related elements across multiple views could be visually connected.

A later iteration added direct two-hospital comparison.

During a VizHub exercise, several AI-generated alternatives were explored, including hospital comparisons by state, ownership and hospital type, distributions of ratings, and multimetric hospital profiles. The Hospital Profile concept was selected because it complemented the existing map and comparison workflow rather than duplicating it.

User testing identified another important design issue: the project had grown into a very long scrolling page. A tester also expected clicking a hospital on the map to connect directly to the comparison workflow.

The current tabbed structure — Explore, Compare, and Hospital Profile — was created in response to that feedback.

## Interaction and Visualization Techniques

The project incorporates several techniques explored throughout the course, including interactive filtering, hover tooltips, interactive color legends, geographic visualization, linked highlighting, coordinated views, pagination, direct selection, comparison views, and experiments with brushing.

Color is used consistently to represent the CMS one-to-five-star rating scale.

Interaction is intended to support progressive disclosure: users first see an overview and then request additional detail by selecting hospitals.

## Challenges and Limitations

One challenge has been deciding how much information to show at once. CMS provides many quality measures, but displaying all of them simultaneously makes the interface difficult to interpret.

Another challenge is communicating what CMS benchmark classifications mean. Terms such as "Mortality Measures Better" are not necessarily intuitive without context, so later versions introduced explanations and clearer distinctions between zero values and unavailable data.

The geographic visualization currently uses approximate ZIP-code centroids. A future version could replace these with exact facility coordinates.

## Future Improvements

The final polishing phase will focus primarily on usability and presentation rather than adding many new visualizations.

Potential improvements include more responsive layouts for laptops and smaller screens, further refinement of the hospital comparison experience, clearer explanatory text, accessibility improvements, and exact hospital coordinates.

## Tools

The project is built with React, TypeScript, D3, Vite, and public CMS hospital data.

AI-assisted development was used extensively throughout the project to prototype ideas, evaluate alternative designs, and translate reference implementations into the React/D3 course framework.

## Project Links

GitHub repository:  
https://github.com/janehoward10/data-visualization-student-starter

Hosted visualization:  
https://janehoward10.github.io/data-visualization-student-starter/

## Screenshots

### Current Hospital Quality Explorer

Add the primary final-project screenshot here.

### Earlier Prototype — Ranked Hospital Ratings

Add an earlier Week 6 or Week 8 screenshot here.

### Interaction Experiment — Brushable Scatterplot Matrix

Add the Week 7 screenshot here.

### Geographic Exploration

Add the Week 10 map screenshot here.

### Hospital Comparison

Add the Week 11 comparison screenshot here.

### VizHub-Inspired Hospital Profile

Add the Week 12 screenshot here.