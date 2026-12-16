# Creating and deleting a database

A database cannot be deleted if a user is connected. When dropping a db, always remember that this action is irreversible. the IF EXISTS may be used to avoid error in case the db does not exist.

```sql
-- creating a database
CREATE DATABASE db_test;

-- deleting a database
DROP DATABASE IF EXISTS db_test;
```

# Creating and deleting tables

Tables have key columns and can have foreign key columns. The foreign keys column contains reference to a value contained in the key column of another table.

Adding a table is done with the CREATE TABLE function. In the parenthesis, the column name, the type and the constraints on the table are added. A serial type is an integer which is automatically incremented, a varchar is a string which length can change, a char is a string which length cannot change and a date is a date. The PRIMARY KEY constraint tells that this is the key of the table and the NOT NULL constraint indicates that the value cannot be empty.

```sql
CREATE TABLE actors (
  actor_id SERIAL PRIMARY KEY,
  first_name varchar(150),
  last_name varchar(150) NOT NULL,
  gender char(1),
  date_of_birth date,
  add_date date,
  update_date date
);
```

To create a reference to another table, we use the REFERENCES keyword followed by the table name and the table key. The type of a foreign key column should be the same as the key value. Here it is an integer (a serial without automatic incrementation).

```sql
CREATE TABLE movies (
  movie_id SERIAL PRIMARY KEY,
  movie_name varchar(100) NOT NULL,
  movie_length int,
  movie_lang varchar(20),
  age_certificate varchar(10),
  release_date date,
  director_id int REFERENCES directors (director_id)
);
```

Some possible types of a column are:

- **serial**, an automatically incremented integer. A value of zero is created when the table is created and it is incremented for each INSERT statement which does not specify the primary key. This means that it is rather a good option to not specify the primary key when inserting in a table with a serial.
- **int**, an integer,
- **date**, a date with only the year, month and day without the time-zone.
- **timestamp**, a date with the year, month, day, the hour, the minutes and the seconds.
- **numeric(x,y)**, a float with x digit before the coma and y after.
- **char(x)**, a string of x characters.
- **varchar(x)**, a string which size can change but which starts at x.

A junction table is a table linking two tables with their keys. In this case the two foreign keys are also primary keys.

```sql
-- junction table
CREATE TABLE movies_actors (
  movie_id int REFERENCES movies (movie_id),
  actor_id int REFERENCES actors (actor_id),
  PRIMARY KEY (movie_id, actor_id)
);
```

Here we see another way of defining a primary key: adding the constraint at the end. Any table can be created like that as well.

```sql
CREATE TABLE movies (
  movie_id SERIAL,
  PRIMARY KEY (movie_id)
);
```

Finally we can delete a table with the DROP TABLE function.

```sql
DROP TABLE movies;
```

# Modifying data in a table

To insert data, we use the INSERT INTO…VALUES… keywords. If the primary key is a serial type, it is a rather good option to never specify it. If a column value is not specified, a default value (like NULL) is assigned.

```sql
INSERT INTO customers (first_name, last_name, email, age)
VALUES ('gatien', 'de bast', 'gatien.debast@gmail.com', 40);
```

Inserting multiple records:

```sql
INSERT INTO customers (first_name, last_name, email, age)
VALUES
  ('gatien', 'de bast', 'gatien.debast@gmail.com', 40),
  ('mathilde', 'de bast', 'mathilde.debast@gmail.com', 30),
  ('mat', 'o''sulivan', 'mat.osulivan@gmail.com', 30),
  ('aubert', 'de bast', 'gatien.debast@gmail.com', 28);
```

The possible values for:

- strings are characters around single quotes. If one of the characters is a quote, we can escape it with an additional quote.
- integers are numbers.

We can use the RETURNING keyword to ask to print certain inserted columns like a SELECT would do. The star \* would print all columns.

```sql
INSERT INTO customers (first_name, last_name, email, age)
VALUES ('francoise', 'bertrand', 'francoise.bertrand@gmail.com', 60)
RETURNING first_name, last_name, age;
```

For updating one or multiple data, we use the UPDATE… SET… syntax with an optional condition defined after the WHERE and printing statement with RETURNING. This printing statement will only return the modified rows. Without any condition statement, all records are updated.

```sql
UPDATE customers
SET first_name = 'kruifthooft', email = 'xa.kruifthooft@hotmail.com'
WHERE first_name = 'xa'
RETURNING first_name, last_name, age;
```

For deleting records from a table we use the DELETE FROM… statement with an optional WHERE and RETURNING clause. This last clause will return the deleted records. Of course, if there is no condition, all records are deleted.

```sql
DELETE FROM customers
WHERE first_name = 'xa'
RETURNING first_name, last_name, age;
```

The **upsert** syntax will insert rows, and in case of conflicts, it can perform an update. This can be specified by the ON CONFLICT clause, which can be followed by the target conflict column and, DO NOTHING or an update statement.

```sql
INSERT INTO t_tags (tag)
VALUES ('glass')
ON CONFLICT (tag) DO NOTHING;

INSERT INTO t_tags (tag)
VALUES ('glass')
ON CONFLICT (tag) DO UPDATE SET tag = 'gdb';
```

# Querying data

The first simple database query is retrieving all records of a table. The start query all columns. It has to be used wisely because if there are a lot of columns, it impacts performance. It is in general not recommended to use the star.

```sql
SELECT * FROM customers;
```

We can query specific columns by specifying them instead of the star.

```sql
SELECT movie_name, movie_lang FROM movies;
```

Aliases can be added to the returned value of the query to rename the column names. If the alias has special characters like an uppercase, or space, or a number, it should be encapsulated in double quotes. The AS keyword is optional. Single quotes should not be used.

```sql
SELECT
  movie_name AS "Movie name",
  movie_lang AS language
FROM movies;
```

We can compute a calculated column from existing columns with SELECT. SELECT can actually be used without FROM clause.

```sql
SELECT movie_name || ' in ' || movie_lang AS "Movie Description"
FROM movies;

-- also a valid syntax
SELECT 10/2;
```

By default the returned values are not sorted. To get them sorted we use the ORDER BY syntax which asks for a list of column names or an expression or an alias, followed by ASC or DESC. The default is ASC.

```sql
SELECT first_name, last_name, date_of_birth, gender
FROM actors
ORDER BY gender, date_of_birth ASC;
```

```sql
SELECT first_name || ' ' || last_name AS surname
FROM actors
ORDER BY LENGTH(first_name) DESC;
```

Inside a SELECT query, the columns in the query have a number starting at 1\. For instance, the following is equivalent to the above first query.

```sql
SELECT first_name, last_name, date_of_birth, gender
FROM actors
ORDER BY 4, 3 ASC;
```

NULL values are special because we cannot be compared with other values. NULLs are by default the last, but we can specify the behavior with NULLS FIRST or NULLS LAST.

```sql
SELECT first_name, last_name, date_of_birth, gender
FROM actors
ORDER BY 3 ASC NULLS FIRST;
```

Finally, we can ask to get the DISTINCT combinations of values asked in the columns. For instance, the following will query all the distinct combinations of movie_lang-director_id. It means that the returned list will not contain twice the same combination.

```sql
SELECT DISTINCT movie_lang, director_id FROM movies;
```

# Filtering Data

To filter data, we use operators:

- comparison operators, like \=, \> ,\<, \<=, \>= and \<\> (not equal)
- logical operators like AND, OR, LIKE (matching), IN, and BETWEEN
- arithmetic operators, like \+, \-, \*, / and % (modulo).

It seems that String value can be compared to integer columns while the reverse is not possible. There is some type coercion here from String to integer. Moreover, String comparison is case-sensitive.

The condition written with operators can use parenthesis. If not used, the priority of operation is applied.

To add a condition to an instruction, we use the WHERE keyword. This where-clause can be added at the end of the UPDATE, DELETE and SELECT queries. It should be placed before the ORDER BY in the SELECT query, after SELECT a.

```sql
SELECT * FROM movies
WHERE movie_lang = 'English';
```

In this where-clause we can use those operators. We cannot use **aliases** in the where-clause.

```sql
SELECT * FROM movies
WHERE movie_lang = 'English' AND age_certificate = '18';
```

```sql
SELECT * FROM movies
WHERE movie_lang <> 'English' AND movie_length < 100;
```

```sql
SELECT * FROM movies
WHERE movie_lang <> 'English' AND release_date > '2000-01-31';
```

The order of execution of a SELECT query, FROM-\>WHERE-\>SELECT-\>ORDRE BY, so it finds the table, it filters the elements, it gets the column and sorts them.

The LIMIT keyword allows us to limit the selected data to the top-x records. LIMIT should be after ORDER BY, after WHERE and after FROM. An OFFSET can be supplied as an integer after the limit-clause. This will shift the top.

```sql
SELECT * FROM movies
WHERE movie_lang = 'English'
ORDER BY movie_length ASC
LIMIT 10;
```

```sql
SELECT * FROM movies
ORDER BY movie_id
LIMIT 10 OFFSET 3;
```

Another way is to use the FETCH keyword, which produce the same result as the LIMIT keyword. The right side is identical to the left side. The FIRST can be replaced by NEXT and ROW can be ROWS.

```sql
SELECT * FROM movies
ORDER BY movie_length DESC
FETCH FIRST 5 ROW ONLY;
```

```sql
SELECT * FROM movies
ORDER BY movie_length DESC
LIMIT 5;
```

```sql
SELECT * FROM movies
ORDER BY movie_length DESC
FETCH FIRST 5 ROW ONLY OFFSET 5;
```

```sql
SELECT * FROM movies
ORDER BY movie_length DESC
LIMIT 5 OFFSET 5;
```

One of the other logical operators is the IN and NOT IN operators. These operators check if a value is in or not in a list of values.

```sql
SELECT * FROM movies
WHERE movie_lang IN ('English', 'Chinese');
```

```sql
SELECT * FROM movies
WHERE movie_lang NOT IN ('English', 'Chinese');
```

BETWEEN and NOT BETWEEN \-clauses filters values of records that are between or equal to a high and low value. The NOT BETWEEN will get values outside the low and high value. The following queries are thus identical.

```sql
SELECT * FROM movies
WHERE director_id >= 4 AND director_id <= 10;
```

```sql
SELECT * FROM movies
WHERE director_id BETWEEN 4 AND 10;
```

The LIKE, ILIKE, NOT LIKE and NOT ILIKE \-clauses filters records based on text pattern. In the mask, % indicate any number (including zero) of characters and \_ indicate a single character. String matching is case-sensitive with LIKE but not with ILIKE.

```sql
SELECT * FROM movies
WHERE movie_name LIKE 'M%';
```

```sql
SELECT * FROM movies
WHERE age_certificate LIKE '_2';
```

The IS NULL and IS NOT NULL retrieve the records which values are null and which are not null. Null means that there is no data.

```sql
SELECT * FROM movies_revenues
WHERE revenues_international IS NULL
```

```sql
SELECT * FROM movies_revenues
WHERE revenues_international = NULL
```

# String concatenation

We can concatenate strings using:

- the \|\| operator, which is like the \+ operator in other languages
- the concat(string, string, …) function
- the concat_ws(separator,string,string, …) function, which will add a separator. ws stands for ‘with separator’.

```sql
SELECT concat_ws(' - ', first_name, last_name) AS "Actor Name"
FROM actors;
```

# Data types

**Boolean** can have two values:

- true, ‘true’, ‘t’, ‘y’, ‘yes’, ‘1’
- false, ‘false’, ‘f’, ‘n’, ‘no’, ‘0’

```sql
CREATE TABLE table_boolean (
  uniqueid serial PRIMARY KEY,
  yesno BOOLEAN NOT NULL
)
```

```sql
INSERT INTO table_boolean (yesno)
VALUES ('t'), (false), ('0');
```

```sql
SELECT * FROM table_boolean
WHERE NOT yesno;
```

**Strings** can be stored in three column types:

- **character(n)** and **char(n)**, where n is a fixed number of characters. If the provided character number is smaller than n, spaces will be added at the end. The default of n is 1\.
- **character varying(n)** and **varchar(n)**, where n is the limit of characters.
- **text** and **varchar**, which stores any string of any length. The limit is 1GB.

If we hit the limit, an error is thrown, unless it ends with spaces. In such a case, the string is truncated.

```sql
Create TABLE table_string (
  id SERIAL PRIMARY KEY,
  col_char CHAR(3),
  col_varcharn VARCHAR(10),
  col_varchar VARCHAR
)
```

```sql
INSERT INTO table_string (col_char, col_varcharn, col_varchar)
VALUES ('123', '1234567890', 'tres long');
```

**Integers** (negative and positive) can be stored with three types:

- **smallint**, which is 2 bytes.
- **integer** or **int**, which is 4 bytes.
- **bigint**, which is 8 bytes.

An error is thrown if the inserted value is larger than the column capacity.

Special types of integer are automatically incremented integers used for primary key:

- **smallserial**, which is 2 bytes.
- **serial**, which is 4 bytes.
- **bigserial**, which is 8 bytes.

Those are not negative or null. The serial data type starts at 1 and is incremented at each insert. Serial id are not recycle.

```sql
CREATE TABLE table_integer (
  id SERIAL PRIMARY KEY,
  col_smallint smallint,
  col_integer int,
  col_bigint bigint
)
```

```sql
INSERT INTO table_string (col_smallint, col_integer, col_bigint)
VALUES (123, 1234567890, 12365);
```

**Numbers** are stored as fixed point numbers or floating pointing numbers. Fixed point means that the decimal point will not move, while floating point allows to move the decimal point to move by adding a power-ten multiplicator. For instance, 100 000 000.01 is stored as is in a fixed point number, and can be stored 1.0e+8 in a floating point.

Fixed points are stored in **decimal(x,y)** or **numeric(x,y)** where x is the total left and right number of digit and y is the number of digit on the right of the coma. For those types, we cannot store numbers exceeding 10^(x-y). Those two types are identical.

Floating points are stored in **real** or **double precision**. real stored 6 digits (4 bytes) and double stores 15 digits (8 bytes).

```sql
CREATE TABLE table_decimal (
  id SERIAL PRIMARY KEY,
  col_decimal DECIMAL(10,2),
  col_numeric NUMERIC(10,2),
  col_real REAL,
  col_double DOUBLE PRECISION
)
```

```sql
INSERT INTO table_decimal (col_decimal, col_numeric, col_real, col_double)
VALUES (12345678.123156548, 12345678.12, 1234567891.123, 1234567891.1231221)
RETURNING *;
```

Some consideration for choosing the right number type:

- Always prefer integer if possible
- Choose decimal if the value should be exact. Floating points may have imprecisions.
- Choose your type by looking into the data. choose the size based on the most constraining data

**Date** and **time** can be stored via 4 different data types:

- **Date**, which is a date in the format YY-MM-DD. It uses 4 bytes. The keyword CURRENT_DATE contains the current date of the system. years can be between 0001 and 9999\.
- **Time(precision**), which is a time in the format hh:mm:ss. the precision is the number of fractional digit for the seconds and it can be up to 6\. the possible format are hh:mm:ss, hh:mm, hhmmss, mm:ss.pppppp, hh:mm:ss.pppppp, hhmmsspppppp. This is type is a time in the day so the hour value cannot be 24 or more, and the second and minute cannot be 60 or more. The current time can be obtained with CURRENT_TIME(precision=6) which returns the time zone as well. To get the current time without time zone, we use LOCALTIME(precision=6). By default, the precision of the second is 6 digits. The hours go from 0 to 23\.
- **Timestamp**, which is a **date** with a **time**. We can use the function now() to get the current timestamp. it will return the time zone but it will be removed to cast down to timestamp. The keyword CURRENT_TIMESTAMP returns the current time stamp.
- **Timestamptz**, which is a **date**, with a **time** with a **time zone**. The function now() returns the current timestamp with the time zone. The function timeofday() returns the current timestamp with a time zone, as a text.

Interval is another type which stores the difference between dates.

```sql
CREATE TABLE table_date (
  id SERIAL PRIMARY KEY,
  col_date DATE DEFAULT CURRENT_DATE,
  col_time TIME(6) DEFAULT CURRENT_TIME,
  col_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  col_timestamptz TIMESTAMPTZ DEFAULT now(),
  col_interval INTERVAL
);
```

```sql
INSERT INTO table_date (col_date, col_time, col_interval, col_timestamptz, col_timestamp)
VALUES
  ('2023-12-19', '12:58:12.456', '4 day 2 hour', '2023-12-19 Z', '2023-12-19'),
  ('2023-12-19', '12:58:12.456', '4 d 2 h 2 m', '2023-12-19 -1', '2023-12-19'),
  ('2023-12-19', '12:58:12.456', '7 w 4 d 2 h ', '2023-12-19 +5', '2023-12-19')
RETURNING *;
```

```sql
SELECT LOCALTIME(2), now(), CURRENT_TIME, CURRENT_TIME(4), CURRENT_DATE;

SELECT
  time '12:00' - time '04:00' AS firstResult,
  now() + interval '4 day 2 hour' AS secondResult,
  (CURRENT_DATE + interval '4 day 2 hour') - now(),
  date '1988-01-10';
```

**UUID** stands for Universal Unique identifier. It should be preferred over SERIAL for generating the ids if the system contains multiple databases because if two databases with the same table use serial, serial will create id clashes. By default, postgre does not provide an algorithm for generating uuids, it relies on third parties like uuid-ossp.

The third party can be added to the database by running the following statement.

```sql
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
```

this extension provides functions to generate uuid:

- uuid_generate_v1(), will generate the uuid based on the timestamp and the mac address of the machine, based on random.
- uuid_generate_v4(), will generate random.

They can be used as default values for primary keys.

```sql
CREATE TABLE table_uuid (
  product_id uuid DEFAULT uuid_generate_v1() PRIMARY KEY,
  product_name varchar(100)
);
```

**Array** columns store multiple values of the same type. We can access the x value in the array with the \[\] operator.

```sql
CREATE TABLE table_array (
  id uuid DEFAULT uuid_generate_v1() PRIMARY KEY,
  col_array_varchar varchar(100)[]
);
```

```sql
INSERT INTO table_array (col_array_varchar)
VALUES
  (ARRAY['pencil', 'pen', 'phone']),
  (ARRAY['computer']);
```

```sql
SELECT * FROM table_array
WHERE col_array_varchar[1] = 'pencil';
```

hstore is storing a list of key-value pairs. It thus stores a kind of std::map. We can access the data of a key with the \-\> operator.

hstore must be installed first with:

```sql
CREATE EXTENSION IF NOT EXISTS hstore;
```

When inserting the same key, the first takes priority. When a property is requested via the \-\> operator but this property does not exist, the value is NULL.

```sql
CREATE TABLE table_array (
  id SERIAL PRIMARY KEY,
  col_hstore hstore
);
```

```sql
INSERT INTO table_hstore (col_hstore)
VALUES
  ('"A"=>"1","A"=>"2"'),
  ('"A"=>"3","B"=>"4"')
RETURNING *;
```

```sql
SELECT col_hstore -> 'A', col_hstore -> 'B'
FROM table_hstore
WHERE col_hstore -> 'A' = '1';
```

Postgre can store **json** with JSON and JSONB types.

For storing, **mac and ip addresses** we can use:

- cidr, for ipv4 and ipv6 networks
- inet, for ipv4 and ipv6 hosts and networks
- macaddr and macaddr8, for mac addresses.

# Modifying table structures and adding constraints

We can **add a column** to an existing table using the ALTER TABLE…ADD COLUMN… syntax. A constraint can be added but if there are records in the db that do not satisfy the constraint, the request throws an error.

```sql
ALTER TABLE persons
ADD COLUMN age INT NOT NULL;
```

```sql
ALTER TABLE persons
ADD COLUMN nationality VARCHAR(20) NOT NULL,
ADD COLUMN email VARCHAR(100) UNIQUE;
```

We can **rename a table**:

```sql
ALTER TABLE persons RENAME TO users;
```

We can **rename a column**:

```sql
ALTER TABLE persons RENAME COLUMN age TO person_age;
```

We can **remove a column**:

```sql
ALTER TABLE persons DROP COLUMN person_age;
```

We can **change the type of a column**. If the previous type cannot be casted automatically to the new type, we need to supply a casting function after the USING keyword.

```sql
ALTER TABLE persons
ALTER COLUMN age TYPE INT USING age::integer;
```

```sql
ALTER TABLE persons
ALTER COLUMN age TYPE VARCHAR(20);
```

We can **set the default value of a column**:

```sql
ALTER TABLE persons
ALTER COLUMN is_enable SET DEFAULT true;
```

There are several **constraint** types. Here are two of them that we can add. The UNIQUE constraint, check that on existing, inserting and updating a column value, that it is unique. The CHECK checks a condition when inserting and updating a column value.

```sql
ALTER TABLE web_links
ADD CONSTRAINT unique_last_target UNIQUE (last_target);
```

```sql
ALTER TABLE web_links
ADD CHECK (is_enable IN ('Y', 'N'));
```

```sql
ALTER TABLE web_links
ADD CHECK (link_url IS NOT NULL);
```

# Data type conversions

## Implicit and explicit conversions

There are implicit (done automatically by the language) and explicit type (done via the explicit call of a function) conversions. In the following example, movie_id is a serial.

```sql
-- no conversion
SELECT * FROM movies WHERE movie_id = 1;

-- implicit conversion
SELECT * FROM movies WHERE movie_id = '1';

-- explicit conversion
SELECT * FROM movies WHERE movie_id = integer '1';
SELECT * FROM movies WHERE movie_id = '1'::integer;
SELECT * FROM movies WHERE movie_id = CAST('1' AS integer);
```

Values, expressions, and table columns can be casted with 1\) the **cast(_value_ as _type_)** function or 2\) the :: operator. The two following queries are identical. Preceding with the type to cast (like above), does not work.

```sql
SELECT CAST(first_name AS char(3)) AS "casted name"
FROM actors;
```

```sql
SELECT first_name::char(3) AS "casted name"
FROM actors;
```

And here are some examples:

```sql
SELECT
  -- CAST from string
  ---- to numbers
  CAST('10.0' AS numeric(10,2)),
  CAST('10.2333' AS double precision),
  ---- to date
  CAST('1988-01-10' AS date),
  CAST('01-JAN-1988' AS date),
  CAST('1988-01-10 10:30:00Z' AS timestamptz),
  ---- to interval
  CAST('1 week 2day 1 h' AS interval),
  ---- to boolean
  CAST('false' AS boolean),
  CAST('f' AS boolean),
  CAST('0' AS boolean),
  CAST('true' AS boolean),
  CAST('t' AS boolean),
  CAST('1' AS boolean),

  -- ::operator from string
  ---- to numbers
  '10.0'::numeric(10,2),
  '10.2333'::double precision,
  ---- to date
  '1988-01-10'::date,
  '01-JAN-1988'::date,
  '1988-01-10 10:30:00Z'::timestamptz,
  ---- to interval
  '5 month'::interval,
  ---- to boolean
  'false'::boolean,
  'f'::boolean,
  '0'::boolean,
  'true'::boolean,
  't'::boolean,
  '1'::boolean
;
```

An explicit conversion should happen when converting a column from one type to another. The basic cast function or ::operator can be used or a much more complex function can be written.

```sql
ALTER TABLE ratings
ALTER COLUMN rating TYPE integer USING rating::integer;
```

```sql
ALTER TABLE ratings
ALTER COLUMN rating TYPE integer
USING CASE
  WHEN rating ~ E'^\\d+$' THEN CAST(rating AS integer)
  ELSE 0
END;
```

## Conversion functions

To convert to a TEXT data type, we have the **to_char(value,format)** functions where the string format is how we want the string to look like after conversion.  
Documentation: [https\://www\.postgresql.org/docs/current/functions-formatting.html](https://www.postgresql.org/docs/current/functions-formatting.html)

```sql
SELECT to_char(1000156, '99999999');
```

```sql
SELECT
  release_date,
  to_char(release_date, 'DD-MM-YYYY-TZ'),
  to_char(release_date, 'Day, DDth Month YYYY')
FROM movies;
```

```sql
SELECT to_char(timestamp '10-01-2020 23:12:12', 'HH12:MI:SS');
```

Converting string to numeric to done with **to_number(string,format)** where the format is the encoding of the string.

```sql
SELECT
  to_number('-1000156', 'S99999999.999'),
  to_number('1000156-', '99999999.999S'),
  to_number('1,000,156.21-', '99G999G999.999S'),
  to_number('100015.6', 'S99999999.999');
```

from string to date, we have the **to_date(string,format)**.

```sql
SELECT
  to_date('10-march-2023', 'DD-month-YYYY'),
  to_date('10032023', 'DDMMYYYY');
```

from string to timestamptz, we have the **to_timestamp(string,format).** As always, including the time zone, if a value is not specified in the date-string, a default value is picked. For the time zone, the default is the one of the server.

```sql
SELECT
  to_timestamp('10-march-2023', 'DD-month-YYYY'),
  to_timestamp('10032023-4', 'DDMMYYYY-TZH');
```

# User-defined data type

## Domains

Domains are simple types, storing one primitive type with some additional constraints. The goal is to make types that can be reused in multiple tables. To create a new type we use the syntax CREATE DOMAIN \<type name\> AS \<primitive type name\> \<constraints\>. The AS is optional and constraints too. In the following example, addr is a new data type.

```sql
CREATE DOMAIN addr AS varchar(100) NOT NULL;

CREATE TABLE location (
  address addr,
  id SERIAL PRIMARY KEY NOT NULL
);

INSERT INTO location (address) VALUES ('London');
```

with a check constraint:

```sql
CREATE DOMAIN positive_numeric AS INT NOT NULL CHECK (VALUE > 0);
```

```sql
CREATE DOMAIN stock_type AS varchar(100) CHECK (VALUE IN ('level', 'movement'));
```

to drop a type:

```sql
DROP DOMAIN stock_type;
```

if some column uses this type, we can use the following command. This will drop the column too. A better solution is to first change the type of the column first.

```sql
DROP DOMAIN stock_type CASCADE;
```

## Types

Types are data types which store more than one primitive type. The syntax is quite similar to the domain declaration. The type can be used in a table too.

```sql
CREATE TYPE address AS (
  city varchar(50),
  country varchar(20)
);
```

```sql
CREATE TABLE companies (
  id serial PRIMARY KEY,
  address address
);
```

To add a value, we use the ROW() function:

```sql
INSERT INTO companies (address)
VALUES
  (ROW('london', 'uk')),
  (ROW('new york', 'us'));
```

We can select a member of a type using the dot operator:

```sql
SELECT (address).country
FROM companies
WHERE (address).city = 'london';
```

of course we can compose types of types:

```sql
CREATE TYPE companies AS (
  id int,
  address address
);
```

```sql
CREATE TABLE customers_del (
  id serial PRIMARY KEY,
  comp companies
)
```

```sql
INSERT INTO customers_del (comp)
VALUES (ROW(1, ROW('london', 'uk')));
```

```sql
SELECT ((comp).address).city FROM customers_del;
```

To delete a type we use the DROP TYPE syntax with the optional keyword CASCADE which will remove the column using this type too.

```sql
DROP TYPE currency CASCADE;
```

## modifying types

Types can be modified with the ALTER TYPE syntax. We can change its name, its owner, its schema, add and remove attributes. If the type is in another schema, we can use the dot operator: schema.typename.

creating:

```sql
CREATE TYPE myaddres AS (
  city varchar(50),
  country varchar(20)
);
```

modifying:

```sql
ALTER TYPE myaddres RENAME TO my_address;
```

```sql
ALTER TYPE my_address OWNER TO gatien;
```

```sql
ALTER TYPE my_address SET SCHEMA test;
ALTER TYPE test.my_address SET SCHEMA public;
```

```sql
ALTER TYPE my_address ADD ATTRIBUTE street varchar(150);
```

```sql
ALTER TYPE my_address DROP ATTRIBUTE street;
```

## Enum type

A special type, the ENUM type which can store a predefined set of values. This enum can be altered by adding extra possible values and changing one of the values.

```sql
CREATE TYPE currency AS ENUM ('USD', 'EUR', 'GBP');
```

```sql
ALTER TYPE currency ADD VALUE 'CFA' AFTER 'EUR';
ALTER TYPE currency ADD VALUE 'RUB' BEFORE 'EURO';
ALTER TYPE currency ADD VALUE 'CHF';
```

```sql
ALTER TYPE currency RENAME VALUE 'EUR' TO 'EURO';
```

We can know all possible values with the following query:

```sql
SELECT enum_range(NULL::currency);
```

When using the enum type in a table, we can assigned a default value:

```sql
CREATE TABLE cron_jobs (
  id serial PRIMARY KEY,
  name varchar(50),
  curr currency DEFAULT 'EURO'
)
```

There is no way to remove a possible value in one line. what we can do is the following (suppose currency is used in stocks table and we want to remove CHF which is replaced by EURO).

```sql
-- change the values in table to the new value
UPDATE stocks SET stock_currency = 'EURO' WHERE stock_currency = 'CHF';

-- changing the column type name
ALTER TYPE currency RENAME TO currency_old;

-- create the new type without the old value
CREATE TYPE currency AS ENUM ('USD', 'EUR', 'GBP', 'CFA', 'RUB');

-- change the type of the column, using a casting function
ALTER TABLE stocks
ALTER COLUMN stock_currency TYPE currency USING job_status::text::currency;

-- delete the phased out type
DROP TYPE currency_old;
```

# Constraints

Constraints are the gatekeeper of the database. They ensure the accuracy and reliability of the data. They can be added on a table or on a column. There are 6 main of constraints.

## NOT NULL constraint

**NOT NULL** constraints ensure that there is always data in a column. We can add such a constraint at creation of the column or table, or even after it.

```sql
CREATE TABLE table_nn (
  id SERIAL PRIMARY KEY,
  nntag TEXT NOT NULL, --add a constraint
  tag TEXT
);

-- the followings do not work because nntag is not provided
-- or the value is provided but NULL
INSERT INTO table_nn (tag) VALUES (NULL);
INSERT INTO table_nn (tag, nntag) VALUES (NULL, NULL);

-- the following works
INSERT INTO table_nn (tag, nntag) VALUES (NULL, '');
```

```sql
ALTER TABLE table_nn ADD COLUMN tag2 TEXT;

-- The following is needed if we have data
UPDATE table_nn SET tag2 = '';

ALTER TABLE table_nn ALTER COLUMN tag2 SET NOT NULL;
```

We can remove the constraint with a similar syntax

```sql
ALTER TABLE table_nn ALTER COLUMN tag2 DROP NOT NULL;
```

## UNIQUE constraint

**UNIQUE** constraint checks that no existing data exists which has similar value. We can add a UNIQUE constraint at creation of the table or the column, and after it. When adding a UNIQUE constraint, we have to name it after the ADD CONSTRAINT statement.

```sql
CREATE TABLE table_unique (
  id SERIAL PRIMARY KEY,
  unique_email TEXT UNIQUE --add a constraint
);

-- the following works
INSERT INTO table_unique (unique_email) VALUES ('gdb@gmail.com');

-- the following does not work
INSERT INTO table_unique (unique_email) VALUES ('gdb@gmail.com');
```

```sql
ALTER TABLE table_unique ADD COLUMN user_name varchar(10);

ALTER TABLE table_unique
ADD CONSTRAINT user_name_unique UNIQUE (user_name);
```

It is also possible to add a UNIQUE constraint on a combination of columns, so that the combination of the values of the column is unique.

```sql
CREATE TABLE product (
  id SERIAL PRIMARY KEY,
  product_id TEXT,
  product_code TEXT,
  UNIQUE (product_id, product_code)
);

-- the following works
INSERT INTO table_unique (product_id, product_code) VALUES ('1', '1');

-- the following works because the combination 1-0 is not there yet
INSERT INTO table_unique (product_id, product_code) VALUES ('1', '0');

-- the following does not work
INSERT INTO table_unique (product_id, product_code) VALUES ('1', '0');
```

```sql
ALTER TABLE product ADD COLUMN location_id TEXT;

ALTER TABLE table_unique
ADD CONSTRAINT productlocation_id_unique UNIQUE (product_id, location_id);
```

The constraint can be removed with the DROP CONSTRAINT query. You need to know the name of the constraint for that.

```sql
ALTER TABLE table_unique DROP CONSTRAINT table_unique_unique_email_key;
```

## DEFAULT constraint

We can tell that the default value for a column is a certain value with the DEFAULT keyword. As we can see, the INSERT will automatically fill the values for those that are not given. The columns without DEFAULT value would have the null value as default.

```sql
-- adding a default value at construction of the table
CREATE TABLE table_default (
  id SERIAL PRIMARY KEY,
  lastname TEXT, -- the default is null
  firstname TEXT DEFAULT 'gatien', -- the default is 'gatien'
  isactice BOOLEAN DEFAUlT 'true' --the default is 'true'
);

INSERT INTO table_default (id) VALUES (1) RETURNING *;
```

We can add or modify a default constraint with the ALTER syntax.

```sql
-- adding a default value after construction
ALTER TABLE table_default ALTER COLUMN lastname SET DEFAULT 'de bast';
INSERT INTO table_default (id) VALUES (2) RETURNING *;

-- modifying the default value
ALTER TABLE table_default ALTER COLUMN isactice SET DEFAULT 'false';
INSERT INTO table_default (id) VALUES (3) RETURNING *;
```

It is also possible to drop a default-value constraint of a column with the ALTER syntax.

```sql
-- droping a default constraint on a column
ALTER TABLE table_default ALTER COLUMN isactice DROP DEFAULT;
INSERT INTO table_default (id) VALUES (4) RETURNING *;
```

## PRIMARY KEY constraint

This constraint uniquely identifies each record in a database table. There can be more UNIQUE columns but there can be only one primary key in a table, which can be the combination of multiple columns. In this case, it is a composite key. Primary key columns must contain unique values. The value inside cannot be null.

The basic way of defining a primary key is at creation of the table: either inline with the column definition, either at the end.

```sql
-- basic pk at construction of the table
CREATE TABLE table_pk_basic (
  id varchar(200) PRIMARY KEY,
  lastname varchar,
  firstname varchar
);
```

```sql
-- basic pk at construction of the table
CREATE TABLE table_pk_basic (
  id varchar(200),
  lastname varchar,
  firstname varchar,
  PRIMARY KEY (id)
);
```

If we can also define composite pk:

```sql
CREATE TABLE table_pk_composite (
  id1 varchar(200),
  id2 varchar(200),
  name varchar,
  PRIMARY KEY (id1, id2)
);
```

After that we can insert data provided that the pk constraint is respect i.e. not null and unique.

```sql
INSERT INTO table_pk_basic (id, lastname, firstname) VALUES ('1', 'gatien', 'debast');

-- the following does not work
INSERT INTO table_pk_basic (id, lastname, firstname) VALUES ('1', 'gatien', 'debast');
INSERT INTO table_pk_basic (id, lastname, firstname) VALUES (null, 'gatien', 'debast');
```

```sql
INSERT INTO table_pk_composite (id1, id2, name) VALUES ('1', '1', 'gatien');
INSERT INTO table_pk_composite (id1, id2, name) VALUES ('1', '0', 'mathilde');

-- does not work
---- cannot be null
INSERT INTO table_pk_composite (id1, id2, name) VALUES ('1', null, 'aubert');
---- the combination already exists
INSERT INTO table_pk_composite (id1, id2, name) VALUES ('1', '1', 'albert');
```

We can then insert data in it provided that the pk stays unique and not null.  
It is possible to remove the pk constraint. We must give the constraint name to the query. Usually it is set by default to \<tablename\>\_pkey.

```sql
-- dropping the constraint
ALTER TABLE table_pk_basic DROP CONSTRAINT table_pk_basic_pkey;
```

Of course we can always add it after creation or after removing it. It is good to use the same convention for its name: \<tablename\>\_pkey. In the parentheses, we can put multiple column name.

```sql
-- adding the pk constraint with a custom constraint name
ALTER TABLE table_pk_basic
ADD CONSTRAINT table_pk_basic_pkey PRIMARY KEY (id);
```

The best way is to simply use the following

```sql
-- adding the pk constraint with default naming
ALTER TABLE table_pk_basic ADD PRIMARY KEY (id);
```

## FOREIGN KEY constraint

A foreign key is a column or a group of columns in a table that reference the primary key of another table. In the following example productid is a foreign key to the product table, in stock table.  
The table containing the foreign key is called the parent table and the other one is called the child table.

```sql
-- product table
CREATE TABLE product (
  productid varchar(200),
  description text,
  PRIMARY KEY (productid)
);

-- stock table
CREATE TABLE stock (
  stockid varchar(200),
  quantity double precision,
  productid varchar(200) REFERENCES product (productid),
  PRIMARY KEY (stockid)
);
```

or

```sql
-- stock table
CREATE TABLE stock (
  stockid varchar(200),
  quantity double precision,
  productid varchar(200),
  PRIMARY KEY (stockid),
  FOREIGN KEY (productid) REFERENCES product (productid)
);
```

Note that we could have added NOT NULL at the end of the line of the foreign key column definition, or before the REFERENCES keyword. We can then add data inside by starting by adding a product. The stock then must contain a valid product id or null. If we try afterward to delete a record in product table, the foreign key constraint can prevent it if a record in the parent table refers to the record we want to delete. Same rule on parent table side with an update statement.

```sql
-- inserting data
INSERT INTO product (productid, description) VALUES ('sku1', 'chocolate');

-- this works
INSERT INTO stock (productid, quantity, stockid) VALUES ('sku1', 50.0, '1');
INSERT INTO stock (productid, quantity, stockid) VALUES (null, 50.0, '2');

-- this does not work
INSERT INTO stock (productid, quantity, stockid) VALUES ('sku2', 50.0, '3');

-- this does not work because 'sku1' is referred
DELETE FROM product WHERE productid = 'sku1';
```

We could have still added the foreign key constraint after creating the table.

```sql
ALTER TABLE stock
ADD FOREIGN KEY (productid) REFERENCES product (productid);
```

or

```sql
ALTER TABLE stock
ADD CONSTRAINT stock_productid_fkey FOREIGN KEY (productid) REFERENCES product (productid);
```

The default name of the fk constraint is \<tablename\>\_\<columnname\>\_fkey. When dropring the constraint, we must supply this name.

```sql
ALTER TABLE stock DROP CONSTRAINT stock_productid_fkey;
```

## CHECK constraint

The check constraint is a custom constraint which uses a boolean expression to check the validity of an INSERT or UPDATE query.

It is first possible to add checks at the creation of a table. In this case, the constraint can be defined inline with the column definition, or after a comma.

```sql
CREATE TABLE staff (
  staff_id serial PRIMARY KEY,
  first_name text,
  last_name text,
  birth_date date NOT NULL CHECK (birth_date > '1900-01-01'),
  joined_date date,
  salary numeric CHECK (salary > 0),
  CHECK (joined_date > birth_date)
);
```

After adding a table we can add a CHECK constraint:

```sql
CREATE TABLE prices (
  price_id SERIAL PRIMARY KEY,
  product_id INT NOT NULL,
  price NUMERIC NOT NULL,
  discount NUMERIC NOT NULL,
  valid_from DATE NOT NULL
);
```

```sql
ALTER TABLE prices
ADD CONSTRAINT price_check CHECK (
  price > 0
  AND discount >= 0
  AND price > discount
);
```

Like any other constraints, CHECK constraints will make sure that we cannot insert data that does not satisfy it.

```sql
-- works
INSERT INTO prices (product_id, price, discount, valid_from)
VALUES ('1', 100, 20, '2024-09-08');

-- does not work
INSERT INTO prices (product_id, price, discount, valid_from)
VALUES ('2', 100, 101, '2024-09-08');
```

## Renaming constraints

```sql
ALTER TABLE <table_name>
RENAME CONSTRAINT <constraint_name_from> TO <constraint_name_to>;
```

This works for CHECK constraints.

## Dropping constraints

if the constraint has a name, we can use the general syntax:

```sql
ALTER TABLE <table_name> DROP CONSTRAINT <constraint_name>;
```

This works for CHECK constraints.

# Sequences

By definition a sequence is an ordered list of integers.

## Creating a sequence

The following will initialize a sequence without any value.

```sql
CREATE SEQUENCE IF NOT EXISTS <sequence_name>;
```

```sql
CREATE SEQUENCE <sequence_name>;
```

for instance

```sql
CREATE SEQUENCE IF NOT EXISTS test_sq;
```

We can create a sequence with a first value different from 1 with:

```sql
CREATE SEQUENCE IF NOT EXISTS <sequence_name> START WITH <value>;
```

```sql
CREATE SEQUENCE <sequence_name> START WITH <value>;
```

for instance, the following will make sure that the first value is 10\.

```sql
CREATE SEQUENCE IF NOT EXISTS test_sq START WITH 10;
```

By default the increment is 1, the start is 1, the minimum is 1 and the max is the big-int max. We can create a sequence and change those default values by giving positive or negative values. In the following statement, the start value should be between the min and the max.

```sql
CREATE SEQUENCE sequence_name
INCREMENT <increment_value>
MINVALUE <min_value>
MAXVALUE <max_value>
START WITH <start_value>;
```

When the max is reached, an error occurs.

By default the type used in the counter is BIGINT, but to minimize data space, we can use INT or SMALLINT too. To change the type:

```sql
CREATE SEQUENCE sequence_name AS <value_type>;
```

The full creation could be for instance:

```sql
CREATE SEQUENCE test AS SMALLINT
INCREMENT 10
MINVALUE 10
MAXVALUE 50
START WITH 10;
```

Sequence can be cyclic if we add the CYCLE keyword at the end of the statement. The default is NO CYCLE:

```sql
CREATE SEQUENCE test AS SMALLINT
INCREMENT -10
MINVALUE -50
MAXVALUE -10
START WITH -10
CYCLE;
```

## Incrementing a sequence

We use the function nextval(string) with the name of the sequence as a string to increment a sequence and to initialize its first value.

```sql
SELECT nextval('test_sq');
```

## Getting a sequence current value

We use currval(string) to get the current integer value.

```sql
SELECT currval('test_sq');
```

## Setting a sequence current value

We use serval(string,int) to set the current value. The new current value must be strictly positive. If we want to set the current value only after using nextval(string) function, we can add an extra boolean parameter.

```sql
SELECT setval('test_sq', 100);
```

```sql
SELECT currval('test_sq'); -- 15
SELECT setval('test_sq', 100, false); -- 15
SELECT nextval('test_sq'); -- 100
```

## Modifying a sequence

We can restart a sequence by using RESTART WITH which as the same effect as serval(string, int, false):

```sql
ALTER SEQUENCE test_sq RESTART WITH 10;
```

We can change the owned of a sequence with OWNED BY:

```sql
ALTER SEQUENCE test_sq OWNED BY users.user_id;
```

## Renaming a sequence

```sql
RENAME SEQUENCE <sequence_name_from> TO <sequence_name_to>;
```

## Deleting a sequence

```sql
DROP SEQUENCE <sequence_name>;
```

## Linking sequence with tables

When we create a table with a SERIAL data type, this data type is linked to a sequence (usually names \<table_name\>\_\<serial_column_name\>\_seq) which automatically increment each time we insert a row in the table to give it the SERIAL column its value. We can use any modifier to this sequence.

For instance, here we create a sequence, we insert some data, we restart to 100 so that the next value of the SERIAL column is 100:

```sql
CREATE TABLE users (
  user_id SERIAL PRIMARY KEY,
  user_name VARCHAR(50)
);

INSERT INTO users (user_name) VALUES ('Mathilde'), ('Gatien');

ALTER SEQUENCE users_user_id_seq RESTART WITH 100;

INSERT INTO users (user_name) VALUES ('Aubert'), ('Albert');

SELECT * FROM users;
-- 1 Mathilde
-- 2 Gatien
-- 100 Aubert
-- 101 Albert
```

We can also attach a sequence to a table column such that its default value is automatically incremented. For doing that, we set the default value of a column to the nexval(string) value:

```sql
CREATE TABLE users (
  user_id INT PRIMARY KEY,
  user_name VARCHAR(50)
);

-- creating the sequence owned by the column
CREATE SEQUENCE users_user_id_sq
START WITH 10
INCREMENT 10
OWNED BY users.user_id;

-- setting the default value to the value returned by the sequence
ALTER TABLE users
ALTER COLUMN user_id SET DEFAULT nextval('users_user_id_sq');

INSERT INTO users (user_name) VALUES ('Mathilde'), ('Gatien'), ('Aubert'), ('Albert');

SELECT * FROM users;
-- 10 Mathilde
-- 20 Gatien
-- 30 Aubert
-- 40 Albert
```

The OWNED BY statement makes sure that the sequence is deleted when the column is deleted.

A sequence can be shared:

```sql
CREATE SEQUENCE common_sq START WITH 100 INCREMENT 10;

CREATE TABLE apples (
  fruit_id INT DEFAULT nextval('common_sq'),
  fruit_name VARCHAR(50)
);

CREATE TABLE pears (
  fruit_id INT DEFAULT nextval('common_sq'),
  fruit_name VARCHAR(50)
);

INSERT INTO apples (fruit_name) VALUES (''), (''), (''), ('') RETURNING *;
INSERT INTO pears (fruit_name) VALUES (''), (''), (''), ('') RETURNING *;
```

We can also make an alphanumeric value:

```sql
CREATE TABLE banana (
  fruit_id VARCHAR(50) DEFAULT 'id_' || nextval('common_sq'),
  fruit_name VARCHAR(50)
);

INSERT INTO banana (fruit_name) VALUES (''), (''), (''), ('') RETURNING *;
```

## Getting all sequence names

Sequence names are stored in a table pg_class:

```sql
SELECT relname FROM pg_class WHERE relkind = 'S';
```

# String functions

## Common functions

We can use the following string functions:

```sql
SELECT
  UPPER('amazing postgresql'), --AMAZING POSTGRESQL
  LOWER('Amazing Postgresql'), --amazing postgresql
  INITCAP('amazing postgresql'), --Amazing Postgresql
  LEFT('amazing postgresql', 3), -- ama
  LEFT('amazing postgresql', 0), -- <empty string>
  LEFT('amazing postgresql', -3), -- amazing postgre
  RIGHT('amazing postgresql', 3), -- sql
  RIGHT('amazing postgresql', -3), -- zing postgresql
  REVERSE('amazing postgresql'), -- lqsergtsop gnizama
  SPLIT_PART('amazing postgresql', ' ', -2), -- amazing
  SPLIT_PART('amazing postgresql', ' ', 1), -- amazing
  SPLIT_PART('amazing postgresql', ' ', 2), -- postgresql
  LENGTH('amazing sql'), -- 11
  char_length('amazing sql'), -- 11
  repeat('sql', 2) -- sqlsql
;
```

We can use them in query to format the output:

```sql
SELECT INITCAP(CONCAT(first_name, ' ', last_name))
FROM directors;
```

```sql
SELECT LEFT(first_name, 3) AS initial
FROM directors
ORDER BY initial;
```

```sql
SELECT
  movie_name,
  SPLIT_PART(to_char(release_date, 'DD-MM-YYYY'), '-', 3) AS release_year
FROM movies;
```

## Trimming functions

The trimming functions deserve a special chapter. The following will always print ‘amazing sql’. In a nutshell, the trimming functions remove spaces by default from the left, right or both sides of a string.

```sql
SELECT
  -- trim function
  TRIM(LEADING FROM ' amazing sql'),
  TRIM(TRAILING FROM 'amazing sql '),
  TRIM(BOTH FROM ' amazing sql '),
  TRIM(LEADING '-' FROM '--amazing sql'),
  TRIM(TRAILING '-' FROM 'amazing sql--'),
  TRIM(BOTH '-' FROM '--amazing sql--'),
  -- LTRIM, equivalent to LEADING case
  LTRIM(' amazing sql'),
  LTRIM('--amazing sql', '-'),
  -- RTRIM, equivalent to TRAILING case
  RTRIM('amazing sql '),
  RTRIM('amazing sql--', '-'),
  -- BTRIM, equivalent to BOTH case
  BTRIM(' amazing sql '),
  BTRIM('--amazing sql--', '-');
```

## Padding functions

Padding functions add **characters** (space character is the default) at the **L**eft or **R**ight of a **string**, such that the **length** of the string is equal to a certain number.  
**L**PAD(**string**, **length** \[,**character**\])  
**R**PAD(**string**, **length** \[,**character**\])

```sql
SELECT
  LPAD('amazing sql', 15),
  RPAD('amazing sql', 15),
  LPAD('amazing sql', 15, '-'),
  RPAD('amazing sql', 15, '-');
```

## IndexOf functions

The Position and strpos functions return the first occurrence position of a string in a string, case-sensitively. The indexing starts at one. Both functions do the same. The reason why there are two, is because Position is defined by ANSI SQL standard.

```sql
SELECT
  POSITION('ing' IN 'amazing sql'), --5
  POSITION('is' IN 'Is this a computer?'), --6
  strpos('amazing sql', 'ing'), --5
  strpos('Is this a computer?', 'is'); --6
```

## Substring

There are two ways of extracting a substring of a string and they both take the start-index and the length of the substring as parameters:

```sql
SELECT
  SUBSTRING('amazing sql' FROM 1 FOR 7), --amazing
  SUBSTRING('amazing sql', 1, 7); --amazing
```

## Replacing function

replaces all strings by another case-sensitively, a main string.

```sql
SELECT
  -- I like dogs
  replace('I like cats', 'cats', 'dogs'),
  -- I like dogs and dogs like dogs
  replace('I like cats and dogs like cats', 'cats', 'dogs'),
  -- I like dogs and dogs like cats
  replace('I like Cats and dogs like cats', 'Cats', 'dogs');
```

# Aggregation

## COUNT

We count the number of values returned by the queries with the COUNT function.

```sql
SELECT COUNT(*) FROM movies;
SELECT COUNT(movie_lang) FROM movies;
```

We can remove the duplicate combination of column values with DISTINCT.

```sql
SELECT COUNT(DISTINCT(movie_lang)) FROM movies;
SELECT DISTINCT movie_lang FROM movies;

SELECT COUNT(DISTINCT(movie_lang, director_id)) FROM movies;
SELECT DISTINCT movie_lang, director_id FROM movies;
```

and we can use a WHERE clause to filter some combinations

```sql
SELECT COUNT(*) FROM movies
WHERE movie_lang = 'English';

SELECT COUNT(DISTINCT(movie_lang, director_id)) FROM movies
WHERE movie_lang = 'English';
```

## SUM

The sum of all number columns can be obtained with the SUM function. The sum applies to the row that satisfies an optional WHERE filter.

```sql
-- adding all revenues_domestic which value is greater than 200.
SELECT SUM(revenues_domestic)
FROM movies_revenues
WHERE revenues_domestic > 200;
```

It is possible to use DISTINCT to not add twice the same value.

```sql
SELECT SUM(DISTINCT revenues_domestic) FROM movies_revenues;
```

## MAX and MIN

The MAX and MIN function returns the max and the min of a column. It is possible to only consider certain rows with a WHERE clause. it works with any type that can be ordered.

```sql
SELECT MAX(movie_length) FROM movies;

-- the max movie_length of the Japanese movies
SELECT MAX(movie_length) FROM movies
WHERE movie_lang = 'Japanese';

-- the date of the first Chinese movies
SELECT MIN(release_date) FROM movies
WHERE movie_lang = 'Chinese';
```

## GREATEST and LEAST

Compared to MAX and MIN which compares rows between them, GREATEST and LEAST compares column values.

```sql
SELECT
  movie_id,
  revenues_international,
  revenues_domestic,
  GREATEST(revenues_international, revenues_domestic) AS largest_revenue,
  LEAST(revenues_international, revenues_domestic) AS smallest_revenue
FROM movies_revenues;
```

## AVG

This function gives the average of all selected column values. it only works with number columns. The NULL values are ignored.

```sql
-- average of all English movie_length
SELECT AVG(movie_length) FROM movies
WHERE movie_lang = 'English';
```

## Mathematical operator

It is possible to use the \+, \-, \*, / and % operator between columns to compute a new column value. NULL column values returns NULL.

```sql
SELECT
  revenues_domestic + revenues_international AS revenues,
  movie_id
FROM movies_revenues
ORDER BY 1;
```

# Date and time functions

## System month date settings

We can know and set the date format setting with:

```sql
SHOW DateStyle;
SET DateStyle = 'ISO, DMY';
```

The first value is the type and can be ISO, Postgres, SQL or German. The second value is the format and can be MDY (Month-Day-Year), DMY or YMD.

## String to date function

The **TO_DATE(string date, string format) \-\> date** function convert a string date with a format, to a real date. The allowed format are documented online [https\://www\.postgresql.org/docs/current/functions-formatting.html](https://www.postgresql.org/docs/current/functions-formatting.html). A date type does not have a time and a time zone

```sql
-- 01-08-2020
SELECT TO_DATE('August-2020', 'Month-YYYY');

-- 03-08-2020
SELECT TO_DATE('3rd-August-2020', 'DDth-Month-YYYY');

-- error
SELECT TO_DATE('gdb-2020', 'Month-YYYY');
```

## string to timestamp function

Similar to TO_DATE but convert to a date with a time and a time zone.

```sql
-- 03-08-2020-20:00:01
SELECT TO_TIMESTAMP('3rd August 2020, 20:00:01', 'DDth Month YYYY, HH24:MI:SS');

-- 03-08-2020-20:00:01.699
SELECT TO_TIMESTAMP('3rd August 2020, 20:00:01.699', 'DDth Month YYYY, HH24:MI:SS.MS');
```

## timestamp to string function

The TO_CHAR can convert a timestamp to a string, with a given format.

```sql
SELECT TO_CHAR(CURRENT_TIMESTAMP, 'DDth Month YYYY - TZH.');
```
