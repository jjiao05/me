---
date: 2026-12-10
topic: Learning
title: Learning about databases
short: Databases
ask: What is a database, and how does it store data?
answer: A database stores data in an organised way, as tables that can be linked to each other, so it's easy to add, delete, look up and change.
---

## My understanding

1. A database gathers data together in an organised way, so it's easy to add, delete, look up and change.
2. A database stores data as tables. Each table has its own rows and columns, and tables can also be linked to each other.
3. Tables in a database: each row is one record, and each column is one property being recorded. For example, each row is one student, and the columns can be the student ID (the primary key), gender, age and so on.
4. A primary key is unique and can't be empty. Look something up by its primary key, and you'll find at most one matching row.
5. A foreign key refers to the primary key of another table, to show how the two tables are connected. For example, in the "Courses" table, number 101 stands for Maths. In the "Enrolments" table, Xiaoming chose 101. So 101 is not only the primary key of "Courses" but also a foreign key in "Enrolments". It means this enrolment matches 101 in the Courses table, which is Maths.
6. SQL: CREATE TABLE makes a table, ALTER TABLE changes a table that already exists, and DROP TABLE deletes a whole table.
7. SQL: INSERT adds data, DELETE deletes data, SELECT looks up data, and UPDATE changes data.



```flow The basic structure of a database
Database
→ What holds the data?
Tables
→ What are they made of?
Rows and columns
→ How to find exactly one row?
Primary key
→ How do tables connect?
Foreign key
→ What do you use to work on them?
SQL
→ What can it do to tables and data?
Add, delete, look up and change
```
