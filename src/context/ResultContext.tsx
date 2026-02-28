import React, { createContext, useContext, useState, useEffect } from 'react';
import { Submission, AnswerPayload } from '../types';

interface ResultContextValue {
    submissions: Submission[];
    submitTest: (
        testId: string,
        studentId: string,
        studentName: string,
        answers: AnswerPayload[],
        totalPoints: number,
        integrityScore: number,
        violationsCount: number,
        score: number
    ) => void;
    getStudentSubmissions: (studentId: string) => Submission[];
    getTestSubmissions: (testId: string) => Submission[];
    getSubmission: (id: string) => Submission | undefined;
}

const ResultContext = createContext<ResultContextValue | null>(null);

const STORAGE_KEY = 'etester-results';

export const ResultProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [submissions, setSubmissions] = useState<Submission[]>(() => {
        try {
            const stored = localStorage.getItem(STORAGE_KEY);
            return stored ? (JSON.parse(stored) as Submission[]) : [];
        } catch {
            return [];
        }
    });

    useEffect(() => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(submissions));
    }, [submissions]);

    const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const submitTest = (
        testId: string,
        studentId: string,
        studentName: string,
        answers: AnswerPayload[],
        totalPoints: number,
        integrityScore: number,
        violationsCount: number,
        score: number
    ) => {
        const newSub: Submission = {
            id: uid(),
            testId,
            studentId,
            studentName,
            answers,
            totalPoints,
            integrityScore,
            violationsCount,
            score,
            submittedAt: new Date().toISOString()
        };
        setSubmissions((prev) => [...prev, newSub]);
    };

    const getStudentSubmissions = (studentId: string) => submissions.filter((s) => s.studentId === studentId);
    const getTestSubmissions = (testId: string) => submissions.filter((s) => s.testId === testId);
    const getSubmission = (id: string) => submissions.find((s) => s.id === id);

    return (
        <ResultContext.Provider value={{ submissions, submitTest, getStudentSubmissions, getTestSubmissions, getSubmission }}>
            {children}
        </ResultContext.Provider>
    );
};

export const useResults = () => {
    const ctx = useContext(ResultContext);
    if (!ctx) throw new Error('useResults must be used within ResultProvider');
    return ctx;
};
