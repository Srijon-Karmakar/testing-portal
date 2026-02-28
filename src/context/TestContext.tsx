import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { Test, Question } from '../types';

// ─── Seed data so the app is non-empty on first load ─────────────────────────
const SEED_TESTS: Test[] = [
    {
        id: 'seed-1',
        title: 'JavaScript Fundamentals',
        description: 'Core JS concepts: closures, async/await, prototypes.',
        duration: 60,
        difficulty: 'Medium',
        tags: ['JavaScript', 'Async'],
        published: true,
        createdAt: new Date().toISOString(),
        questions: [
            {
                id: 'q1',
                type: 'mcq',
                title: 'Closure Definition',
                description: 'Which statement best describes a closure in JavaScript?',
                options: [
                    'A function that returns another function',
                    'A function that has access to its own scope, the outer function scope, and the global scope',
                    'A method defined inside a class',
                    'An immediately invoked function expression',
                ],
                answer: 1,
                points: 10,
            },
            {
                id: 'q2',
                type: 'code',
                title: 'Debounce Implementation',
                description: 'Implement a `debounce(fn, delay)` function that delays calling `fn` until `delay` ms have elapsed since the last invocation.',
                template: 'function debounce(fn: Function, delay: number) {\n  // your solution\n}',
                language: 'typescript',
                constraints: ['Must return a function', 'Must clear previous timer on each call'],
                examples: [{ input: 'debounce(fn, 300)', output: 'A debounced version of fn' }],
                points: 20,
            },
        ],
    },
    {
        id: 'seed-2',
        title: 'Data Structures & Algorithms',
        description: 'Binary trees, graph traversal, dynamic programming.',
        duration: 90,
        difficulty: 'Hard',
        tags: ['Algorithms', 'Python'],
        published: true,
        createdAt: new Date().toISOString(),
        questions: [
            {
                id: 'q3',
                type: 'code',
                title: 'Balanced Parentheses',
                description: 'Implement `isBalanced(str: string): boolean` — returns true if every opening bracket has a matching close in the correct order.',
                template: 'function isBalanced(str: string): boolean {\n  \n}',
                language: 'typescript',
                constraints: ['O(n) time', 'O(n) space'],
                examples: [
                    { input: '"(())"', output: 'true' },
                    { input: '"())"', output: 'false' },
                ],
                points: 30,
            },
        ],
    },
];

// ─── Context ──────────────────────────────────────────────────────────────────
interface TestContextValue {
    tests: Test[];
    getTest: (id: string) => Test | undefined;
    createTest: (data: Omit<Test, 'id' | 'createdAt' | 'questions' | 'published'>) => Test;
    updateTest: (id: string, data: Partial<Omit<Test, 'id' | 'createdAt' | 'questions'>>) => void;
    deleteTest: (id: string) => void;
    publishTest: (id: string) => void;
    unpublishTest: (id: string) => void;
    addQuestion: (testId: string, question: Omit<Question, 'id'>) => void;
    updateQuestion: (testId: string, qId: string, data: Partial<Question>) => void;
    deleteQuestion: (testId: string, qId: string) => void;
    reorderQuestions: (testId: string, questions: Question[]) => void;
}

const TestContext = createContext<TestContextValue | null>(null);

const STORAGE_KEY = 'etester-tests';

export const TestProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [tests, setTests] = useState<Test[]>(() => {
        try {
            const stored = localStorage.getItem(STORAGE_KEY);
            return stored ? (JSON.parse(stored) as Test[]) : SEED_TESTS;
        } catch {
            return SEED_TESTS;
        }
    });

    // Persist to localStorage on every change
    useEffect(() => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(tests));
    }, [tests]);

    const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const getTest = useCallback((id: string) => tests.find((t) => t.id === id), [tests]);

    const createTest = useCallback((data: Omit<Test, 'id' | 'createdAt' | 'questions' | 'published'>): Test => {
        const newTest: Test = { ...data, id: uid(), createdAt: new Date().toISOString(), questions: [], published: false };
        setTests((prev) => [...prev, newTest]);
        return newTest;
    }, []);

    const updateTest = useCallback((id: string, data: Partial<Omit<Test, 'id' | 'createdAt' | 'questions'>>) => {
        setTests((prev) => prev.map((t) => (t.id === id ? { ...t, ...data } : t)));
    }, []);

    const deleteTest = useCallback((id: string) => {
        setTests((prev) => prev.filter((t) => t.id !== id));
    }, []);

    const publishTest = useCallback((id: string) => {
        setTests((prev) => prev.map((t) => (t.id === id ? { ...t, published: true } : t)));
    }, []);

    const unpublishTest = useCallback((id: string) => {
        setTests((prev) => prev.map((t) => (t.id === id ? { ...t, published: false } : t)));
    }, []);

    const addQuestion = useCallback((testId: string, question: Omit<Question, 'id'>) => {
        const newQ = { ...question, id: uid() } as Question;
        setTests((prev) =>
            prev.map((t) => (t.id === testId ? { ...t, questions: [...t.questions, newQ] } : t))
        );
    }, []);

    const updateQuestion = useCallback((testId: string, qId: string, data: Partial<Question>) => {
        setTests((prev) =>
            prev.map((t) =>
                t.id === testId
                    ? { ...t, questions: t.questions.map((q) => (q.id === qId ? { ...q, ...data } as Question : q)) }
                    : t
            )
        );
    }, []);

    const deleteQuestion = useCallback((testId: string, qId: string) => {
        setTests((prev) =>
            prev.map((t) =>
                t.id === testId ? { ...t, questions: t.questions.filter((q) => q.id !== qId) } : t
            )
        );
    }, []);

    const reorderQuestions = useCallback((testId: string, questions: Question[]) => {
        setTests((prev) => prev.map((t) => (t.id === testId ? { ...t, questions } : t)));
    }, []);

    return (
        <TestContext.Provider value={{ tests, getTest, createTest, updateTest, deleteTest, publishTest, unpublishTest, addQuestion, updateQuestion, deleteQuestion, reorderQuestions }}>
            {children}
        </TestContext.Provider>
    );
};

export const useTests = () => {
    const ctx = useContext(TestContext);
    if (!ctx) throw new Error('useTests must be used within TestProvider');
    return ctx;
};
