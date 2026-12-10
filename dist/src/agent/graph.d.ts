import type { AskResponse, Citation, Outcome, RetrievedSection } from "../models.js";
/**
 * Flow: route -> retrieve -> grade -> (generate | rewrite -> retrieve -> grade -> (generate | refuse))
 *
 * Access control is not decided here: every retrieval goes through the knowledge
 * service, which derives the caller's team from the API key and filters the index.
 */
type Route = "knowledge" | "out_of_scope";
/** One unit of evidence: a sentence (no-LLM mode) or a whole section (LLM mode). */
type Evidence = {
    section: RetrievedSection;
    text: string;
    score: number;
    order: number;
};
/** Compiled agent graph (also used by scripts/draw-graph.ts to export the diagram). */
export declare function buildGraph(): import("@langchain/langgraph").CompiledStateGraph<import("@langchain/langgraph").StateType<{
    apiKey: {
        (): import("@langchain/langgraph").LastValue<string>;
        (annotation: import("@langchain/langgraph").SingleReducer<string, string>): import("@langchain/langgraph").BinaryOperatorAggregate<string, string>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
    question: {
        (): import("@langchain/langgraph").LastValue<string>;
        (annotation: import("@langchain/langgraph").SingleReducer<string, string>): import("@langchain/langgraph").BinaryOperatorAggregate<string, string>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
    routeDecision: {
        (): import("@langchain/langgraph").LastValue<Route>;
        (annotation: import("@langchain/langgraph").SingleReducer<Route, Route>): import("@langchain/langgraph").BinaryOperatorAggregate<Route, Route>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
    query: {
        (): import("@langchain/langgraph").LastValue<string>;
        (annotation: import("@langchain/langgraph").SingleReducer<string, string>): import("@langchain/langgraph").BinaryOperatorAggregate<string, string>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
    topK: {
        (): import("@langchain/langgraph").LastValue<number>;
        (annotation: import("@langchain/langgraph").SingleReducer<number, number>): import("@langchain/langgraph").BinaryOperatorAggregate<number, number>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
    rewriteAttempted: {
        (): import("@langchain/langgraph").LastValue<boolean>;
        (annotation: import("@langchain/langgraph").SingleReducer<boolean, boolean>): import("@langchain/langgraph").BinaryOperatorAggregate<boolean, boolean>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
    results: {
        (): import("@langchain/langgraph").LastValue<RetrievedSection[]>;
        (annotation: import("@langchain/langgraph").SingleReducer<RetrievedSection[], RetrievedSection[]>): import("@langchain/langgraph").BinaryOperatorAggregate<RetrievedSection[], RetrievedSection[]>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
    evidence: {
        (): import("@langchain/langgraph").LastValue<Evidence[]>;
        (annotation: import("@langchain/langgraph").SingleReducer<Evidence[], Evidence[]>): import("@langchain/langgraph").BinaryOperatorAggregate<Evidence[], Evidence[]>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
    answer: {
        (): import("@langchain/langgraph").LastValue<string>;
        (annotation: import("@langchain/langgraph").SingleReducer<string, string>): import("@langchain/langgraph").BinaryOperatorAggregate<string, string>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
    citations: {
        (): import("@langchain/langgraph").LastValue<Citation[]>;
        (annotation: import("@langchain/langgraph").SingleReducer<Citation[], Citation[]>): import("@langchain/langgraph").BinaryOperatorAggregate<Citation[], Citation[]>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
    outcome: {
        (): import("@langchain/langgraph").LastValue<Outcome>;
        (annotation: import("@langchain/langgraph").SingleReducer<Outcome, Outcome>): import("@langchain/langgraph").BinaryOperatorAggregate<Outcome, Outcome>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
}>, import("@langchain/langgraph").UpdateType<{
    apiKey: {
        (): import("@langchain/langgraph").LastValue<string>;
        (annotation: import("@langchain/langgraph").SingleReducer<string, string>): import("@langchain/langgraph").BinaryOperatorAggregate<string, string>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
    question: {
        (): import("@langchain/langgraph").LastValue<string>;
        (annotation: import("@langchain/langgraph").SingleReducer<string, string>): import("@langchain/langgraph").BinaryOperatorAggregate<string, string>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
    routeDecision: {
        (): import("@langchain/langgraph").LastValue<Route>;
        (annotation: import("@langchain/langgraph").SingleReducer<Route, Route>): import("@langchain/langgraph").BinaryOperatorAggregate<Route, Route>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
    query: {
        (): import("@langchain/langgraph").LastValue<string>;
        (annotation: import("@langchain/langgraph").SingleReducer<string, string>): import("@langchain/langgraph").BinaryOperatorAggregate<string, string>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
    topK: {
        (): import("@langchain/langgraph").LastValue<number>;
        (annotation: import("@langchain/langgraph").SingleReducer<number, number>): import("@langchain/langgraph").BinaryOperatorAggregate<number, number>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
    rewriteAttempted: {
        (): import("@langchain/langgraph").LastValue<boolean>;
        (annotation: import("@langchain/langgraph").SingleReducer<boolean, boolean>): import("@langchain/langgraph").BinaryOperatorAggregate<boolean, boolean>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
    results: {
        (): import("@langchain/langgraph").LastValue<RetrievedSection[]>;
        (annotation: import("@langchain/langgraph").SingleReducer<RetrievedSection[], RetrievedSection[]>): import("@langchain/langgraph").BinaryOperatorAggregate<RetrievedSection[], RetrievedSection[]>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
    evidence: {
        (): import("@langchain/langgraph").LastValue<Evidence[]>;
        (annotation: import("@langchain/langgraph").SingleReducer<Evidence[], Evidence[]>): import("@langchain/langgraph").BinaryOperatorAggregate<Evidence[], Evidence[]>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
    answer: {
        (): import("@langchain/langgraph").LastValue<string>;
        (annotation: import("@langchain/langgraph").SingleReducer<string, string>): import("@langchain/langgraph").BinaryOperatorAggregate<string, string>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
    citations: {
        (): import("@langchain/langgraph").LastValue<Citation[]>;
        (annotation: import("@langchain/langgraph").SingleReducer<Citation[], Citation[]>): import("@langchain/langgraph").BinaryOperatorAggregate<Citation[], Citation[]>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
    outcome: {
        (): import("@langchain/langgraph").LastValue<Outcome>;
        (annotation: import("@langchain/langgraph").SingleReducer<Outcome, Outcome>): import("@langchain/langgraph").BinaryOperatorAggregate<Outcome, Outcome>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
}>, "retrieve" | "refuseAnswer" | "generate" | "rewrite" | "__start__" | "route" | "grade", {
    apiKey: {
        (): import("@langchain/langgraph").LastValue<string>;
        (annotation: import("@langchain/langgraph").SingleReducer<string, string>): import("@langchain/langgraph").BinaryOperatorAggregate<string, string>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
    question: {
        (): import("@langchain/langgraph").LastValue<string>;
        (annotation: import("@langchain/langgraph").SingleReducer<string, string>): import("@langchain/langgraph").BinaryOperatorAggregate<string, string>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
    routeDecision: {
        (): import("@langchain/langgraph").LastValue<Route>;
        (annotation: import("@langchain/langgraph").SingleReducer<Route, Route>): import("@langchain/langgraph").BinaryOperatorAggregate<Route, Route>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
    query: {
        (): import("@langchain/langgraph").LastValue<string>;
        (annotation: import("@langchain/langgraph").SingleReducer<string, string>): import("@langchain/langgraph").BinaryOperatorAggregate<string, string>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
    topK: {
        (): import("@langchain/langgraph").LastValue<number>;
        (annotation: import("@langchain/langgraph").SingleReducer<number, number>): import("@langchain/langgraph").BinaryOperatorAggregate<number, number>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
    rewriteAttempted: {
        (): import("@langchain/langgraph").LastValue<boolean>;
        (annotation: import("@langchain/langgraph").SingleReducer<boolean, boolean>): import("@langchain/langgraph").BinaryOperatorAggregate<boolean, boolean>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
    results: {
        (): import("@langchain/langgraph").LastValue<RetrievedSection[]>;
        (annotation: import("@langchain/langgraph").SingleReducer<RetrievedSection[], RetrievedSection[]>): import("@langchain/langgraph").BinaryOperatorAggregate<RetrievedSection[], RetrievedSection[]>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
    evidence: {
        (): import("@langchain/langgraph").LastValue<Evidence[]>;
        (annotation: import("@langchain/langgraph").SingleReducer<Evidence[], Evidence[]>): import("@langchain/langgraph").BinaryOperatorAggregate<Evidence[], Evidence[]>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
    answer: {
        (): import("@langchain/langgraph").LastValue<string>;
        (annotation: import("@langchain/langgraph").SingleReducer<string, string>): import("@langchain/langgraph").BinaryOperatorAggregate<string, string>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
    citations: {
        (): import("@langchain/langgraph").LastValue<Citation[]>;
        (annotation: import("@langchain/langgraph").SingleReducer<Citation[], Citation[]>): import("@langchain/langgraph").BinaryOperatorAggregate<Citation[], Citation[]>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
    outcome: {
        (): import("@langchain/langgraph").LastValue<Outcome>;
        (annotation: import("@langchain/langgraph").SingleReducer<Outcome, Outcome>): import("@langchain/langgraph").BinaryOperatorAggregate<Outcome, Outcome>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
}, {
    apiKey: {
        (): import("@langchain/langgraph").LastValue<string>;
        (annotation: import("@langchain/langgraph").SingleReducer<string, string>): import("@langchain/langgraph").BinaryOperatorAggregate<string, string>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
    question: {
        (): import("@langchain/langgraph").LastValue<string>;
        (annotation: import("@langchain/langgraph").SingleReducer<string, string>): import("@langchain/langgraph").BinaryOperatorAggregate<string, string>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
    routeDecision: {
        (): import("@langchain/langgraph").LastValue<Route>;
        (annotation: import("@langchain/langgraph").SingleReducer<Route, Route>): import("@langchain/langgraph").BinaryOperatorAggregate<Route, Route>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
    query: {
        (): import("@langchain/langgraph").LastValue<string>;
        (annotation: import("@langchain/langgraph").SingleReducer<string, string>): import("@langchain/langgraph").BinaryOperatorAggregate<string, string>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
    topK: {
        (): import("@langchain/langgraph").LastValue<number>;
        (annotation: import("@langchain/langgraph").SingleReducer<number, number>): import("@langchain/langgraph").BinaryOperatorAggregate<number, number>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
    rewriteAttempted: {
        (): import("@langchain/langgraph").LastValue<boolean>;
        (annotation: import("@langchain/langgraph").SingleReducer<boolean, boolean>): import("@langchain/langgraph").BinaryOperatorAggregate<boolean, boolean>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
    results: {
        (): import("@langchain/langgraph").LastValue<RetrievedSection[]>;
        (annotation: import("@langchain/langgraph").SingleReducer<RetrievedSection[], RetrievedSection[]>): import("@langchain/langgraph").BinaryOperatorAggregate<RetrievedSection[], RetrievedSection[]>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
    evidence: {
        (): import("@langchain/langgraph").LastValue<Evidence[]>;
        (annotation: import("@langchain/langgraph").SingleReducer<Evidence[], Evidence[]>): import("@langchain/langgraph").BinaryOperatorAggregate<Evidence[], Evidence[]>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
    answer: {
        (): import("@langchain/langgraph").LastValue<string>;
        (annotation: import("@langchain/langgraph").SingleReducer<string, string>): import("@langchain/langgraph").BinaryOperatorAggregate<string, string>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
    citations: {
        (): import("@langchain/langgraph").LastValue<Citation[]>;
        (annotation: import("@langchain/langgraph").SingleReducer<Citation[], Citation[]>): import("@langchain/langgraph").BinaryOperatorAggregate<Citation[], Citation[]>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
    outcome: {
        (): import("@langchain/langgraph").LastValue<Outcome>;
        (annotation: import("@langchain/langgraph").SingleReducer<Outcome, Outcome>): import("@langchain/langgraph").BinaryOperatorAggregate<Outcome, Outcome>;
        Root: <S extends import("@langchain/langgraph").StateDefinition>(sd: S) => import("@langchain/langgraph").AnnotationRoot<S>;
    };
}, import("@langchain/langgraph").StateDefinition>;
export declare function runAsk(apiKey: string, question: string): Promise<AskResponse>;
export {};
